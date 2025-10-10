-- Alterar tabela b2b_contratos para garantir campos necessários
ALTER TABLE public.b2b_contratos 
ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS motivo_perda TEXT;

-- Alterar tabela b2b_activities para suportar atividades automáticas
ALTER TABLE public.b2b_activities 
ADD COLUMN IF NOT EXISTS origin_contract_id UUID REFERENCES public.b2b_contratos(id),
ADD COLUMN IF NOT EXISTS auto_generated BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS activity_type TEXT;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_b2b_activities_origin_contract ON public.b2b_activities(origin_contract_id);
CREATE INDEX IF NOT EXISTS idx_b2b_activities_auto_generated ON public.b2b_activities(auto_generated);
CREATE INDEX IF NOT EXISTS idx_b2b_contratos_closed_at ON public.b2b_contratos(closed_at);

-- Update RLS policies for the new columns
DROP POLICY IF EXISTS "KAM can manage own activities" ON public.b2b_activities;
CREATE POLICY "KAM can manage own activities" 
ON public.b2b_activities 
FOR ALL 
USING (assigned_to = auth.uid() OR created_by = auth.uid());

-- Function to generate follow-up activities
CREATE OR REPLACE FUNCTION public.generate_followup_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_title TEXT;
  activity_description TEXT;
  activity_type_val TEXT;
  due_date_offset INTERVAL;
  kam_id UUID;
BEGIN
  -- Only trigger when status changes to closed states
  IF NEW.estado != OLD.estado AND NEW.estado IN ('ganho', 'perdido') THEN
    
    -- Set closed_at timestamp if not already set
    IF NEW.closed_at IS NULL THEN
      NEW.closed_at = now();
    END IF;
    
    -- Get the KAM responsible for this contract
    kam_id := NEW.id_kam;
    
    -- Generate appropriate follow-up activity based on status
    IF NEW.estado = 'ganho' THEN
      activity_title := 'Follow-up Pós-Venda';
      activity_description := 'Contactar cliente para aferir satisfação e explorar oportunidades de upsell. Contrato fechado com sucesso em ' || 
                             to_char(NEW.closed_at, 'DD/MM/YYYY') || '.';
      activity_type_val := 'pos_venda';
      due_date_offset := INTERVAL '7 days';
      
    ELSIF NEW.estado = 'perdido' THEN
      activity_title := 'Recuperação de Contrato Perdido';
      activity_description := 'Retomar contacto para tentar converter após perda' || 
                             CASE WHEN NEW.motivo_perda IS NOT NULL 
                                  THEN ' (motivo: ' || NEW.motivo_perda || ')' 
                                  ELSE '' 
                             END || '. Contrato perdido em ' || to_char(NEW.closed_at, 'DD/MM/YYYY') || '.';
      activity_type_val := 'recuperacao';
      due_date_offset := INTERVAL '30 days';
    END IF;
    
    -- Create the follow-up activity
    INSERT INTO public.b2b_activities (
      title,
      description,
      deal_type,
      deal_id,
      assigned_to,
      created_by,
      due_date,
      status,
      origin_contract_id,
      auto_generated,
      activity_type
    ) VALUES (
      activity_title,
      activity_description,
      'contract_followup',
      NEW.id,
      kam_id,
      kam_id, -- System generated but attributed to KAM
      (NEW.closed_at + due_date_offset)::DATE,
      'pendente',
      NEW.id,
      TRUE,
      activity_type_val
    );
    
    -- Log the automatic activity creation
    RAISE NOTICE 'Auto-generated % activity for contract % assigned to KAM %', 
                 activity_type_val, NEW.id, kam_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for automatic follow-up generation
DROP TRIGGER IF EXISTS generate_followup_activity_trigger ON public.b2b_contratos;
CREATE TRIGGER generate_followup_activity_trigger
  BEFORE UPDATE ON public.b2b_contratos
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_followup_activity();

-- Function to get follow-up statistics for coordination
CREATE OR REPLACE FUNCTION public.get_followup_stats(
  p_start_date DATE DEFAULT (now() - INTERVAL '30 days')::DATE,
  p_end_date DATE DEFAULT now()::DATE
) RETURNS TABLE (
  total_auto_activities INTEGER,
  completed_followups INTEGER,
  pending_followups INTEGER,
  overdue_followups INTEGER,
  pos_venda_activities INTEGER,
  recuperacao_activities INTEGER,
  completion_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_auto_activities,
    COUNT(CASE WHEN status = 'concluida' THEN 1 END)::INTEGER as completed_followups,
    COUNT(CASE WHEN status = 'pendente' THEN 1 END)::INTEGER as pending_followups,
    COUNT(CASE WHEN status = 'pendente' AND due_date < CURRENT_DATE THEN 1 END)::INTEGER as overdue_followups,
    COUNT(CASE WHEN activity_type = 'pos_venda' THEN 1 END)::INTEGER as pos_venda_activities,
    COUNT(CASE WHEN activity_type = 'recuperacao' THEN 1 END)::INTEGER as recuperacao_activities,
    CASE 
      WHEN COUNT(*) > 0 THEN 
        ROUND((COUNT(CASE WHEN status = 'concluida' THEN 1 END)::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
      ELSE 0 
    END as completion_rate
  FROM public.b2b_activities
  WHERE auto_generated = TRUE
    AND created_at::DATE BETWEEN p_start_date AND p_end_date;
END;
$$;

-- Function to get KAM follow-up performance
CREATE OR REPLACE FUNCTION public.get_kam_followup_performance()
RETURNS TABLE (
  kam_id UUID,
  kam_name TEXT,
  total_auto_activities INTEGER,
  completed_activities INTEGER,
  overdue_activities INTEGER,
  completion_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.assigned_to as kam_id,
    p.nome as kam_name,
    COUNT(*)::INTEGER as total_auto_activities,
    COUNT(CASE WHEN a.status = 'concluida' THEN 1 END)::INTEGER as completed_activities,
    COUNT(CASE WHEN a.status = 'pendente' AND a.due_date < CURRENT_DATE THEN 1 END)::INTEGER as overdue_activities,
    CASE 
      WHEN COUNT(*) > 0 THEN 
        ROUND((COUNT(CASE WHEN a.status = 'concluida' THEN 1 END)::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
      ELSE 0 
    END as completion_rate
  FROM public.b2b_activities a
  JOIN public.profiles p ON p.user_id = a.assigned_to
  WHERE a.auto_generated = TRUE
    AND p.role = 'kam'
    AND p.estado = 'ativo'
  GROUP BY a.assigned_to, p.nome
  ORDER BY completion_rate DESC, total_auto_activities DESC;
END;
$$;