-- Criar tabela de logs para transferências MGM
CREATE TABLE IF NOT EXISTS public.transferencias_mgm (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comercial_origem UUID NOT NULL,
  comercial_destino UUID NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('completa', 'seletiva')),
  motivo TEXT,
  contactos_transferidos INTEGER DEFAULT 0,
  tarefas_transferidas INTEGER DEFAULT 0,
  transferido_por UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.transferencias_mgm ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Coordination can view all MGM transfers" 
ON public.transferencias_mgm 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "System can create MGM transfer logs" 
ON public.transferencias_mgm 
FOR INSERT 
WITH CHECK (true);

-- Add index for better performance
CREATE INDEX idx_transferencias_mgm_origem ON public.transferencias_mgm(comercial_origem);
CREATE INDEX idx_transferencias_mgm_destino ON public.transferencias_mgm(comercial_destino);
CREATE INDEX idx_transferencias_mgm_created_at ON public.transferencias_mgm(created_at);

-- Create enhanced MGM transfer function
CREATE OR REPLACE FUNCTION public.transfer_mgm_network_enhanced(
  p_comercial_origem UUID,
  p_comercial_destino UUID,
  p_contactos_ids UUID[] DEFAULT NULL,
  p_tipo TEXT DEFAULT 'completa',
  p_motivo TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected_contacts INTEGER := 0;
  affected_tasks INTEGER := 0;
  transfer_log_id UUID;
  contact_record RECORD;
BEGIN
  -- Check if current user is coordinator or direção
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação e direção podem transferir redes MGM';
  END IF;

  -- Validate input
  IF p_comercial_origem = p_comercial_destino THEN
    RAISE EXCEPTION 'Comercial de origem e destino devem ser diferentes';
  END IF;

  -- Check if target comercial exists and is active
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = p_comercial_destino AND role IN ('comercial', 'kam') AND estado = 'ativo'
  ) THEN
    RAISE EXCEPTION 'Comercial de destino deve estar ativo';
  END IF;

  IF p_tipo = 'completa' THEN
    -- Transfer all MGM contacts from origin to destination
    UPDATE rede_mgm 
    SET 
      comercial_id = p_comercial_destino,
      updated_at = now()
    WHERE comercial_id = p_comercial_origem;
    
    GET DIAGNOSTICS affected_contacts = ROW_COUNT;

    -- Transfer related tasks
    UPDATE tarefas_comerciais 
    SET 
      comercial_id = p_comercial_destino,
      updated_at = now()
    WHERE comercial_id = p_comercial_origem 
      AND contacto_mgm_id IS NOT NULL
      AND estado IN ('pendente');
    
    GET DIAGNOSTICS affected_tasks = ROW_COUNT;
    
  ELSIF p_tipo = 'seletiva' THEN
    -- Transfer only selected contacts
    IF p_contactos_ids IS NULL OR array_length(p_contactos_ids, 1) = 0 THEN
      RAISE EXCEPTION 'Para transferência seletiva, deve especificar contactos';
    END IF;

    -- Use the existing transfer_mgm_subtree function for each selected contact
    FOR contact_record IN 
      SELECT id FROM rede_mgm 
      WHERE id = ANY(p_contactos_ids) AND comercial_id = p_comercial_origem
    LOOP
      PERFORM transfer_mgm_subtree(contact_record.id, p_comercial_destino);
      affected_contacts := affected_contacts + 1;
    END LOOP;

    -- Transfer related tasks for selected contacts
    UPDATE tarefas_comerciais 
    SET 
      comercial_id = p_comercial_destino,
      updated_at = now()
    WHERE comercial_id = p_comercial_origem 
      AND contacto_mgm_id = ANY(p_contactos_ids)
      AND estado IN ('pendente');
    
    GET DIAGNOSTICS affected_tasks = ROW_COUNT;
  END IF;

  -- Log the transfer
  INSERT INTO transferencias_mgm (
    comercial_origem,
    comercial_destino,
    tipo,
    motivo,
    contactos_transferidos,
    tarefas_transferidas,
    transferido_por,
    metadata
  ) VALUES (
    p_comercial_origem,
    p_comercial_destino,
    p_tipo,
    p_motivo,
    affected_contacts,
    affected_tasks,
    auth.uid(),
    jsonb_build_object(
      'contactos_ids', COALESCE(p_contactos_ids, ARRAY[]::UUID[]),
      'timestamp', extract(epoch from now())
    )
  )
  RETURNING id INTO transfer_log_id;

  RETURN jsonb_build_object(
    'success', true,
    'affected_contacts', affected_contacts,
    'affected_tasks', affected_tasks,
    'transfer_log_id', transfer_log_id,
    'tipo', p_tipo
  );
END;
$$;