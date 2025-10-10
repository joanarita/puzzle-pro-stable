-- Add new fields to b2b_activities for pausing and temporary transfers
ALTER TABLE b2b_activities 
ADD COLUMN IF NOT EXISTS is_paused boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS temporary_assigned_to uuid REFERENCES profiles(user_id),
ADD COLUMN IF NOT EXISTS pause_reason text,
ADD COLUMN IF NOT EXISTS paused_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS original_due_date date;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_b2b_activities_is_paused ON b2b_activities(is_paused);
CREATE INDEX IF NOT EXISTS idx_b2b_activities_temp_assigned ON b2b_activities(temporary_assigned_to);

-- Create substitution management table
CREATE TABLE IF NOT EXISTS b2b_kam_substitutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kam_origem uuid NOT NULL REFERENCES profiles(user_id),
  kam_destino uuid REFERENCES profiles(user_id), -- Can be null if just pausing
  data_inicio date NOT NULL,
  data_fim date,
  motivo text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('pausa_total', 'transferencia_criticas')),
  status text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa', 'finalizada')),
  atividades_pausadas integer DEFAULT 0,
  atividades_transferidas integer DEFAULT 0,
  created_by uuid NOT NULL REFERENCES profiles(user_id),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on new table
ALTER TABLE b2b_kam_substitutions ENABLE ROW LEVEL SECURITY;

-- RLS policies for substitutions table
CREATE POLICY "Coordination can manage all substitutions" ON b2b_kam_substitutions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
    )
  );

CREATE POLICY "KAMs can view own substitutions" ON b2b_kam_substitutions
  FOR SELECT USING (
    kam_origem = auth.uid() OR kam_destino = auth.uid()
  );

-- Function to pause B2B activities for a KAM
CREATE OR REPLACE FUNCTION pause_b2b_activities(
  kam_id_param uuid,
  motivo_param text DEFAULT 'Substituição em loja'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activities_count integer;
  result jsonb;
BEGIN
  -- Check if current user has coordination permissions
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação pode pausar atividades B2B';
  END IF;

  -- Update activities to paused state
  UPDATE b2b_activities 
  SET 
    is_paused = true,
    pause_reason = motivo_param,
    paused_at = now(),
    original_due_date = CASE WHEN original_due_date IS NULL THEN due_date ELSE original_due_date END,
    updated_at = now()
  WHERE 
    assigned_to = kam_id_param 
    AND status = 'pendente'
    AND is_paused = false;
  
  GET DIAGNOSTICS activities_count = ROW_COUNT;

  result := jsonb_build_object(
    'success', true,
    'activities_paused', activities_count,
    'kam_id', kam_id_param,
    'reason', motivo_param
  );

  RETURN result;
END;
$$;

-- Function to transfer critical activities to another KAM
CREATE OR REPLACE FUNCTION transfer_critical_activities(
  kam_origem_param uuid,
  kam_destino_param uuid,
  days_threshold integer DEFAULT 3
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  transferred_count integer;
  activity_record RECORD;
  result jsonb;
BEGIN
  -- Check if current user has coordination permissions
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação pode transferir atividades B2B';
  END IF;

  -- Verify destination KAM exists and is active
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = kam_destino_param AND role = 'kam' AND estado = 'ativo'
  ) THEN
    RAISE EXCEPTION 'KAM de destino não encontrado ou inativo';
  END IF;

  transferred_count := 0;

  -- Find and transfer critical activities
  FOR activity_record IN
    SELECT id, title, description, due_date
    FROM b2b_activities
    WHERE assigned_to = kam_origem_param
      AND status = 'pendente'
      AND is_paused = false
      AND due_date <= (CURRENT_DATE + days_threshold)
  LOOP
    -- Update activity with temporary assignment
    UPDATE b2b_activities
    SET 
      temporary_assigned_to = kam_destino_param,
      pause_reason = 'Transferida temporariamente - substituição',
      updated_at = now()
    WHERE id = activity_record.id;

    -- Log the transfer
    INSERT INTO b2b_activity_transfer_log (
      activity_id,
      kam_origem,
      kam_destino,
      motivo,
      transferido_por
    ) VALUES (
      activity_record.id,
      kam_origem_param,
      kam_destino_param,
      'Transferência temporária durante substituição',
      auth.uid()
    );

    transferred_count := transferred_count + 1;
  END LOOP;

  result := jsonb_build_object(
    'success', true,
    'activities_transferred', transferred_count,
    'kam_origem', kam_origem_param,
    'kam_destino', kam_destino_param
  );

  RETURN result;
END;
$$;

-- Function to resume B2B activities after substitution
CREATE OR REPLACE FUNCTION resume_b2b_activities(kam_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  resumed_count integer;
  returned_count integer;
  result jsonb;
BEGIN
  -- Check if current user has coordination permissions
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação pode reativar atividades B2B';
  END IF;

  -- Resume paused activities
  UPDATE b2b_activities 
  SET 
    is_paused = false,
    pause_reason = NULL,
    paused_at = NULL,
    -- Extend due date by the number of days paused
    due_date = CASE 
      WHEN paused_at IS NOT NULL THEN 
        original_due_date + (CURRENT_DATE - DATE(paused_at))
      ELSE due_date
    END,
    updated_at = now()
  WHERE 
    assigned_to = kam_id_param 
    AND is_paused = true;
  
  GET DIAGNOSTICS resumed_count = ROW_COUNT;

  -- Return temporarily transferred activities
  UPDATE b2b_activities 
  SET 
    temporary_assigned_to = NULL,
    pause_reason = NULL,
    updated_at = now()
  WHERE 
    assigned_to = kam_id_param 
    AND temporary_assigned_to IS NOT NULL;
  
  GET DIAGNOSTICS returned_count = ROW_COUNT;

  result := jsonb_build_object(
    'success', true,
    'activities_resumed', resumed_count,
    'activities_returned', returned_count,
    'kam_id', kam_id_param
  );

  RETURN result;
END;
$$;

-- Function to create substitution record (fixed parameter order)
CREATE OR REPLACE FUNCTION create_kam_substitution(
  kam_origem_id uuid,
  data_inicio_param date,
  motivo_param text,
  tipo_param text,
  kam_destino_id uuid DEFAULT NULL,
  data_fim_param date DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  substitution_id uuid;
  pause_result jsonb;
  transfer_result jsonb;
  activities_paused integer := 0;
  activities_transferred integer := 0;
BEGIN
  -- Check if current user has coordination permissions
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação pode criar substituições';
  END IF;

  -- Process activities based on type
  IF tipo_param = 'pausa_total' THEN
    pause_result := pause_b2b_activities(kam_origem_id, motivo_param);
    activities_paused := (pause_result->>'activities_paused')::integer;
  ELSIF tipo_param = 'transferencia_criticas' AND kam_destino_id IS NOT NULL THEN
    transfer_result := transfer_critical_activities(kam_origem_id, kam_destino_id);
    activities_transferred := (transfer_result->>'activities_transferred')::integer;
    -- Also pause non-critical activities
    pause_result := pause_b2b_activities(kam_origem_id, motivo_param);
    activities_paused := (pause_result->>'activities_paused')::integer;
  END IF;

  -- Create substitution record
  INSERT INTO b2b_kam_substitutions (
    kam_origem,
    kam_destino,
    data_inicio,
    data_fim,
    motivo,
    tipo,
    atividades_pausadas,
    atividades_transferidas,
    created_by
  ) VALUES (
    kam_origem_id,
    kam_destino_id,
    data_inicio_param,
    data_fim_param,
    motivo_param,
    tipo_param,
    activities_paused,
    activities_transferred,
    auth.uid()
  ) RETURNING id INTO substitution_id;

  RETURN substitution_id;
END;
$$;

-- Function to finalize substitution
CREATE OR REPLACE FUNCTION finalize_kam_substitution(substitution_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  substitution_record RECORD;
  resume_result jsonb;
BEGIN
  -- Check if current user has coordination permissions
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação pode finalizar substituições';
  END IF;

  -- Get substitution details
  SELECT * INTO substitution_record
  FROM b2b_kam_substitutions
  WHERE id = substitution_id_param AND status = 'ativa';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Substituição não encontrada ou já finalizada';
  END IF;

  -- Resume activities for the original KAM
  resume_result := resume_b2b_activities(substitution_record.kam_origem);

  -- Update substitution record
  UPDATE b2b_kam_substitutions
  SET 
    status = 'finalizada',
    data_fim = CURRENT_DATE,
    updated_at = now()
  WHERE id = substitution_id_param;

  RETURN jsonb_build_object(
    'success', true,
    'substitution_id', substitution_id_param,
    'resume_result', resume_result
  );
END;
$$;

-- Update RLS policies for b2b_activities to handle temporary assignments
DROP POLICY IF EXISTS "KAM can manage own activities" ON b2b_activities;
CREATE POLICY "KAM can manage own activities" ON b2b_activities
  FOR ALL USING (
    assigned_to = auth.uid() OR 
    temporary_assigned_to = auth.uid() OR 
    created_by = auth.uid()
  );