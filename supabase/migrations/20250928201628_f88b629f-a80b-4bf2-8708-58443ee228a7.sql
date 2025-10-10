-- Add triggers to automatically set created_by and ownership fields

-- Function to set ownership fields on insert
CREATE OR REPLACE FUNCTION set_b2b_ownership_fields()
RETURNS TRIGGER AS $$
BEGIN
  -- Set created_by to current user
  NEW.created_by = auth.uid();
  
  -- For partners, ensure owner_kam_id and id_kam are set
  IF TG_TABLE_NAME = 'b2b_parceiros' THEN
    IF NEW.owner_kam_id IS NULL THEN
      NEW.owner_kam_id = auth.uid();
    END IF;
    IF NEW.id_kam IS NULL THEN
      NEW.id_kam = auth.uid();
    END IF;
  END IF;
  
  -- For contracts, ensure id_kam is set
  IF TG_TABLE_NAME = 'b2b_contratos' THEN
    IF NEW.id_kam IS NULL THEN
      NEW.id_kam = auth.uid();
    END IF;
  END IF;
  
  -- For activities, ensure id_kam is set
  IF TG_TABLE_NAME = 'b2b_atividades' THEN
    IF NEW.id_kam IS NULL THEN
      NEW.id_kam = auth.uid();
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public';

-- Create triggers for automatic ownership tracking
CREATE TRIGGER set_b2b_parceiros_ownership
  BEFORE INSERT ON b2b_parceiros
  FOR EACH ROW
  EXECUTE FUNCTION set_b2b_ownership_fields();

CREATE TRIGGER set_b2b_contratos_ownership
  BEFORE INSERT ON b2b_contratos
  FOR EACH ROW
  EXECUTE FUNCTION set_b2b_ownership_fields();

CREATE TRIGGER set_b2b_atividades_ownership
  BEFORE INSERT ON b2b_atividades
  FOR EACH ROW
  EXECUTE FUNCTION set_b2b_ownership_fields();

CREATE TRIGGER set_b2b_contactos_ownership
  BEFORE INSERT ON b2b_parceiros_contactos
  FOR EACH ROW
  EXECUTE FUNCTION set_b2b_ownership_fields();

-- Function to validate user permissions for portfolio transfers
CREATE OR REPLACE FUNCTION validate_b2b_transfer_permissions(
  table_name text,
  record_id uuid,
  new_owner_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  current_user_role text;
BEGIN
  -- Get current user role
  SELECT role INTO current_user_role 
  FROM profiles 
  WHERE user_id = auth.uid();
  
  -- Only coordination can transfer ownership
  IF current_user_role != 'coordenacao' THEN
    RAISE EXCEPTION 'Apenas coordenação pode transferir propriedade de registos';
  END IF;
  
  -- Verify the new owner is a valid KAM
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = new_owner_id AND role = 'kam' AND estado = 'ativo'
  ) THEN
    RAISE EXCEPTION 'Novo proprietário deve ser um KAM ativo';
  END IF;
  
  RETURN true;
END;
$$;

-- Enhanced partner reassignment function with proper validation
CREATE OR REPLACE FUNCTION b2b_parceiro_reassign_enhanced(
  p_parceiro uuid, 
  p_novo_kam uuid, 
  p_motivo text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_antigo uuid;
  v_result jsonb;
BEGIN
  -- Validate permissions
  PERFORM validate_b2b_transfer_permissions('b2b_parceiros', p_parceiro, p_novo_kam);

  -- Get old owner
  SELECT owner_kam_id INTO v_antigo 
  FROM b2b_parceiros 
  WHERE id = p_parceiro FOR UPDATE;
  
  IF v_antigo IS NULL THEN
    RAISE EXCEPTION 'Parceiro não encontrado';
  END IF;

  -- Update partner ownership
  UPDATE b2b_parceiros 
  SET 
    owner_kam_id = p_novo_kam,
    id_kam = p_novo_kam,
    created_by = p_novo_kam
  WHERE id = p_parceiro;

  -- Update related contracts
  UPDATE b2b_contratos 
  SET 
    id_kam = p_novo_kam,
    created_by = p_novo_kam
  WHERE id_parceiro = p_parceiro;

  -- Update related activities
  UPDATE b2b_atividades 
  SET 
    id_kam = p_novo_kam,
    created_by = p_novo_kam
  WHERE id_parceiro = p_parceiro;

  -- Update related contacts
  UPDATE b2b_parceiros_contactos 
  SET created_by = p_novo_kam
  WHERE parceiro_id = p_parceiro;

  -- Log the reassignment
  INSERT INTO b2b_parceiros_atribuicoes(
    parceiro_id, 
    de_kam, 
    para_kam, 
    motivo, 
    created_by
  ) VALUES (
    p_parceiro, 
    v_antigo, 
    p_novo_kam, 
    p_motivo, 
    auth.uid()
  );

  SELECT jsonb_build_object(
    'success', true,
    'parceiro_id', p_parceiro,
    'antigo_kam', v_antigo,
    'novo_kam', p_novo_kam,
    'motivo', p_motivo
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Enhanced portfolio transfer function
CREATE OR REPLACE FUNCTION b2b_transfer_portfolio_enhanced(
  p_de_kam uuid, 
  p_para_kam uuid, 
  p_motivo text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_count_parceiros int;
  v_count_contratos int;
  v_count_atividades int;
  v_transfer_id uuid;
BEGIN
  -- Validate permissions
  PERFORM validate_b2b_transfer_permissions('portfolio', NULL, p_para_kam);

  -- Transfer partners
  UPDATE b2b_parceiros 
  SET 
    owner_kam_id = p_para_kam,
    id_kam = p_para_kam,
    created_by = p_para_kam
  WHERE owner_kam_id = p_de_kam;
  GET DIAGNOSTICS v_count_parceiros = ROW_COUNT;

  -- Transfer direct contracts
  UPDATE b2b_contratos 
  SET 
    id_kam = p_para_kam,
    created_by = p_para_kam
  WHERE id_kam = p_de_kam;
  GET DIAGNOSTICS v_count_contratos = ROW_COUNT;

  -- Transfer activities
  UPDATE b2b_atividades 
  SET 
    id_kam = p_para_kam,
    created_by = p_para_kam
  WHERE id_kam = p_de_kam;
  GET DIAGNOSTICS v_count_atividades = ROW_COUNT;

  -- Transfer contacts
  UPDATE b2b_parceiros_contactos 
  SET created_by = p_para_kam
  WHERE created_by = p_de_kam;

  -- Log the transfer
  INSERT INTO b2b_portfolio_transfers (
    de_kam, 
    para_kam, 
    total_parceiros, 
    total_contratos,
    motivo, 
    created_by
  ) VALUES (
    p_de_kam, 
    p_para_kam, 
    v_count_parceiros,
    v_count_contratos,
    COALESCE(p_motivo, 'Transferência completa de portfolio'), 
    auth.uid()
  )
  RETURNING id INTO v_transfer_id;

  RETURN jsonb_build_object(
    'success', true,
    'transferred_partners', v_count_parceiros,
    'transferred_contracts', v_count_contratos,
    'transferred_activities', v_count_atividades,
    'transfer_id', v_transfer_id
  );
END;
$$;