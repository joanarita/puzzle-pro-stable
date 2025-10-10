-- Add missing fields to b2b_simulacoes table
ALTER TABLE b2b_simulacoes 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'guardada' CHECK (status IN ('guardada', 'convertida', 'descartada')),
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES profiles(user_id),
ADD COLUMN IF NOT EXISTS followup_activity_id uuid REFERENCES b2b_activities(id);

-- Update existing records to have created_by = kam_id
UPDATE b2b_simulacoes SET created_by = kam_id WHERE created_by IS NULL;

-- Make created_by NOT NULL after updating existing records
ALTER TABLE b2b_simulacoes ALTER COLUMN created_by SET NOT NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_b2b_simulacoes_status ON b2b_simulacoes(status);
CREATE INDEX IF NOT EXISTS idx_b2b_simulacoes_followup ON b2b_simulacoes(followup_activity_id);

-- Function to generate follow-up activities from simulations
CREATE OR REPLACE FUNCTION generate_followup_from_simulation()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sim RECORD;
  activity_id UUID;
BEGIN
  -- Find simulations that are 'guardada' and older than 48 hours without follow-up activity
  FOR sim IN 
    SELECT id, kam_id, created_by, created_at, consumo_mensal_kwh, duracao_meses, cma_kwh
    FROM b2b_simulacoes
    WHERE status = 'guardada'
      AND followup_activity_id IS NULL
      AND created_at < (now() - INTERVAL '48 hours')
      AND NOT EXISTS (
        SELECT 1 FROM b2b_contratos c 
        WHERE c.id_kam = b2b_simulacoes.kam_id 
          AND c.created_at > b2b_simulacoes.created_at 
          AND c.created_at < (b2b_simulacoes.created_at + INTERVAL '72 hours')
      )
  LOOP
    -- Create follow-up activity
    INSERT INTO b2b_activities (
      title,
      description, 
      status,
      assigned_to,
      created_by,
      deal_id,
      deal_type,
      activity_type,
      due_date,
      auto_generated
    ) VALUES (
      'Follow-up de Simulação B2B',
      'Revisitar simulação B2B (CMA: ' || sim.cma_kwh || ' kWh, ' || sim.duracao_meses || ' meses) e tentar converter em contrato',
      'pendente',
      sim.created_by,
      sim.created_by,
      sim.id,
      'simulation',
      'followup_simulacao',
      sim.created_at + INTERVAL '3 days',
      true
    ) RETURNING id INTO activity_id;
    
    -- Update simulation with activity reference
    UPDATE b2b_simulacoes 
    SET followup_activity_id = activity_id
    WHERE id = sim.id;
    
  END LOOP;
END;
$$;

-- Function to mark simulation as converted when contract is created
CREATE OR REPLACE FUNCTION mark_simulation_converted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sim_id UUID;
BEGIN
  -- Find simulation that might be related to this contract
  SELECT s.id INTO sim_id
  FROM b2b_simulacoes s
  WHERE s.kam_id = NEW.id_kam
    AND s.status = 'guardada'
    AND s.cma_kwh = NEW.cma_kwh
    AND s.created_at > (NEW.created_at - INTERVAL '7 days')
    AND s.created_at < NEW.created_at
  ORDER BY s.created_at DESC
  LIMIT 1;
  
  IF sim_id IS NOT NULL THEN
    -- Update simulation status
    UPDATE b2b_simulacoes 
    SET status = 'convertida'
    WHERE id = sim_id;
    
    -- Mark associated activity as completed
    UPDATE b2b_activities 
    SET status = 'concluida', updated_at = now()
    WHERE id = (
      SELECT followup_activity_id 
      FROM b2b_simulacoes 
      WHERE id = sim_id
    )
    AND status = 'pendente';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for contract creation
DROP TRIGGER IF EXISTS trg_mark_simulation_converted ON b2b_contratos;
CREATE TRIGGER trg_mark_simulation_converted
  AFTER INSERT ON b2b_contratos
  FOR EACH ROW
  EXECUTE FUNCTION mark_simulation_converted();

-- Function to get simulation follow-up stats
CREATE OR REPLACE FUNCTION get_simulation_followup_stats(kam_id_param uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
  where_clause text := '';
BEGIN
  -- Build where clause based on role
  IF kam_id_param IS NOT NULL THEN
    where_clause := 'WHERE s.kam_id = $1';
  END IF;
  
  EXECUTE format('
    SELECT jsonb_build_object(
      ''total_simulations'', COUNT(*),
      ''guardadas'', COUNT(*) FILTER (WHERE s.status = ''guardada''),
      ''convertidas'', COUNT(*) FILTER (WHERE s.status = ''convertida''),
      ''descartadas'', COUNT(*) FILTER (WHERE s.status = ''descartada''),
      ''with_followup'', COUNT(*) FILTER (WHERE s.followup_activity_id IS NOT NULL),
      ''pending_followups'', COUNT(*) FILTER (WHERE a.status = ''pendente'' AND s.followup_activity_id IS NOT NULL),
      ''completed_followups'', COUNT(*) FILTER (WHERE a.status = ''concluida'' AND s.followup_activity_id IS NOT NULL),
      ''conversion_rate'', CASE 
        WHEN COUNT(*) FILTER (WHERE s.status IN (''guardada'', ''convertida'')) > 0 
        THEN ROUND((COUNT(*) FILTER (WHERE s.status = ''convertida'')::numeric / 
                   COUNT(*) FILTER (WHERE s.status IN (''guardada'', ''convertida''))::numeric) * 100, 2)
        ELSE 0 
      END
    )
    FROM b2b_simulacoes s
    LEFT JOIN b2b_activities a ON a.id = s.followup_activity_id
    %s
  ', where_clause)
  INTO result
  USING kam_id_param;
  
  RETURN result;
END;
$$;

-- RLS policies for new columns
DROP POLICY IF EXISTS "KAM can manage own simulations" ON b2b_simulacoes;
CREATE POLICY "KAM can manage own simulations" ON b2b_simulacoes
  FOR ALL USING (kam_id = auth.uid()) WITH CHECK (kam_id = auth.uid());