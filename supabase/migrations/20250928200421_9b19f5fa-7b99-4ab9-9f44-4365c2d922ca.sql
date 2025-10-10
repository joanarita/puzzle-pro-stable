-- Fix search_path for the trigger function
CREATE OR REPLACE FUNCTION create_followup_tasks_for_won_deal()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Only for direct deals that changed to 'ganho'
  IF NEW.origem = 'direto' AND NEW.estado = 'ganho' AND OLD.estado != 'ganho' THEN
    -- Create follow-up tasks
    INSERT INTO b2b_followup_tasks (contrato_id, titulo, descricao, prazo) VALUES
    (NEW.id, 'Contacto pós-venda (7 dias)', 'Contactar cliente para verificar satisfação inicial', now() + interval '7 days'),
    (NEW.id, 'Follow-up mensal', 'Contacto mensal de acompanhamento', now() + interval '30 days'),
    (NEW.id, 'Revisão trimestral', 'Revisão trimestral do contrato e satisfação', now() + interval '90 days');
  END IF;
  
  -- Create recovery alert for lost deals
  IF NEW.origem = 'direto' AND NEW.estado = 'perdido' AND OLD.estado != 'perdido' THEN
    INSERT INTO b2b_recovery_alerts (contrato_id, motivo_perda) 
    VALUES (NEW.id, 'Negócio perdido - agendar recontacto');
  END IF;
  
  RETURN NEW;
END;
$$;