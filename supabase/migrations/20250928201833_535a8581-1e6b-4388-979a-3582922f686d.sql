-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS set_b2b_parceiros_ownership ON b2b_parceiros;
DROP TRIGGER IF EXISTS set_b2b_contratos_ownership ON b2b_contratos;
DROP TRIGGER IF EXISTS set_b2b_atividades_ownership ON b2b_atividades;
DROP TRIGGER IF EXISTS set_b2b_contactos_ownership ON b2b_parceiros_contactos;

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS set_b2b_ownership_fields();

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