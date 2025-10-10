-- Add role_origin column to rede_mgm table to prevent duplication between Comercial and KAM

-- Create enum for role origin
CREATE TYPE public.mgm_role_origin AS ENUM ('comercial', 'kam');

-- Add role_origin column with default
ALTER TABLE public.rede_mgm 
ADD COLUMN role_origin public.mgm_role_origin NOT NULL DEFAULT 'comercial';

-- Create index for better query performance
CREATE INDEX idx_rede_mgm_role_origin ON public.rede_mgm(role_origin);

-- Create compound index for comercial_id and role_origin (common query pattern)
CREATE INDEX idx_rede_mgm_comercial_role ON public.rede_mgm(comercial_id, role_origin);

-- Update RLS policies to include role_origin filtering
DROP POLICY IF EXISTS "Comerciais can manage own MGM contacts" ON public.rede_mgm;
DROP POLICY IF EXISTS "KAM can manage own MGM contacts" ON public.rede_mgm;
DROP POLICY IF EXISTS "Coordination can view all MGM contacts" ON public.rede_mgm;

-- Comercial can only see/manage contacts they created with comercial role_origin
CREATE POLICY "Comerciais can manage own MGM contacts"
ON public.rede_mgm
FOR ALL
TO authenticated
USING (
  comercial_id = auth.uid() AND 
  role_origin = 'comercial' AND
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'comercial')
)
WITH CHECK (
  comercial_id = auth.uid() AND 
  role_origin = 'comercial' AND
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'comercial')
);

-- KAM can only see/manage contacts they created with kam role_origin
CREATE POLICY "KAM can manage own MGM contacts"
ON public.rede_mgm
FOR ALL
TO authenticated
USING (
  comercial_id = auth.uid() AND 
  role_origin = 'kam' AND
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
)
WITH CHECK (
  comercial_id = auth.uid() AND 
  role_origin = 'kam' AND
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
);

-- Coordination can view all MGM contacts regardless of role_origin
CREATE POLICY "Coordination can view all MGM contacts"
ON public.rede_mgm
FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao'))
);

-- Update transfer_mgm_network_enhanced function to respect role_origin
CREATE OR REPLACE FUNCTION public.transfer_mgm_network_enhanced(
  p_comercial_origem uuid, 
  p_comercial_destino uuid, 
  p_contactos_ids uuid[] DEFAULT NULL::uuid[], 
  p_tipo text DEFAULT 'completa'::text, 
  p_motivo text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  affected_contacts INTEGER := 0;
  affected_tasks INTEGER := 0;
  transfer_log_id UUID;
  origem_role text;
BEGIN
  -- Check if current user is coordinator or direção
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação e direção podem transferir redes MGM';
  END IF;

  -- Get the role_origin from the source comercial
  SELECT COALESCE(
    (SELECT role FROM profiles WHERE user_id = p_comercial_origem),
    'comercial'
  )::text INTO origem_role;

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
    -- Transfer all MGM contacts from origin to destination (only same role_origin)
    UPDATE rede_mgm 
    SET 
      comercial_id = p_comercial_destino,
      updated_at = now()
    WHERE comercial_id = p_comercial_origem
    AND role_origin = origem_role::mgm_role_origin;
    
    GET DIAGNOSTICS affected_contacts = ROW_COUNT;

    -- Transfer related tasks
    UPDATE tarefas_comerciais 
    SET 
      comercial_id = p_comercial_destino,
      updated_at = now()
    WHERE comercial_id = p_comercial_origem 
      AND contacto_mgm_id IS NOT NULL
      AND estado IN ('pendente', 'em_andamento');
      
    GET DIAGNOSTICS affected_tasks = ROW_COUNT;
  ELSE
    -- Transfer specific contacts (if provided)
    IF p_contactos_ids IS NOT NULL THEN
      UPDATE rede_mgm
      SET
        comercial_id = p_comercial_destino,
        updated_at = now()
      WHERE id = ANY(p_contactos_ids)
      AND comercial_id = p_comercial_origem
      AND role_origin = origem_role::mgm_role_origin;
      
      GET DIAGNOSTICS affected_contacts = ROW_COUNT;

      -- Transfer related tasks for selected contacts
      UPDATE tarefas_comerciais
      SET
        comercial_id = p_comercial_destino,
        updated_at = now()
      WHERE contacto_mgm_id = ANY(p_contactos_ids)
      AND comercial_id = p_comercial_origem
      AND estado IN ('pendente', 'em_andamento');
      
      GET DIAGNOSTICS affected_tasks = ROW_COUNT;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'affected_contacts', affected_contacts,
    'affected_tasks', affected_tasks,
    'comercial_origem', p_comercial_origem,
    'comercial_destino', p_comercial_destino,
    'role_origin', origem_role
  );
END;
$function$;