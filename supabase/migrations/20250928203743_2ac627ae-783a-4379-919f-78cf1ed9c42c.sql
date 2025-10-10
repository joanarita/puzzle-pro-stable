-- Create function to process alerts
CREATE OR REPLACE FUNCTION public.process_b2b_alerts()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  config RECORD;
  alert_count INTEGER := 0;
  partner_record RECORD;
  contract_record RECORD;
  notification_id UUID;
BEGIN
  -- Process each active alert configuration
  FOR config IN 
    SELECT * FROM b2b_alert_configs WHERE enabled = true
  LOOP
    -- Process prospeccao stalled alerts
    IF config.type = 'prospeccao_stalled' THEN
      FOR partner_record IN
        SELECT p.*, pr.nome as kam_nome, pr.user_id as kam_user_id
        FROM b2b_parceiros p
        JOIN profiles pr ON pr.user_id = p.owner_kam_id
        WHERE p.estado = 'prospeccao'
          AND p.updated_at < (now() - (config.days_threshold || ' days')::interval)
          AND NOT EXISTS (
            SELECT 1 FROM b2b_notifications n 
            WHERE n.related_id = p.id 
              AND n.type = 'alert_prospeccao' 
              AND n.created_at > (now() - '24 hours'::interval)
              AND n.status != 'dismissed'
          )
      LOOP
        INSERT INTO b2b_notifications (
          type, title, message, user_id, related_id, related_type, priority, channels
        ) VALUES (
          'alert_prospeccao',
          'Parceiro Parado em Prospecção',
          'O parceiro "' || partner_record.nome || '" está parado em prospecção há ' || config.days_threshold || ' dias',
          partner_record.kam_user_id,
          partner_record.id,
          'partner',
          config.priority,
          config.channels
        ) RETURNING id INTO notification_id;
        
        -- Create metric
        INSERT INTO b2b_alert_metrics (notification_id, metric_type) 
        VALUES (notification_id, 'generated');
        
        alert_count := alert_count + 1;
      END LOOP;
    END IF;

    -- Process proposta stalled alerts
    IF config.type = 'proposta_stalled' THEN
      FOR partner_record IN
        SELECT p.*, pr.nome as kam_nome, pr.user_id as kam_user_id
        FROM b2b_parceiros p
        JOIN profiles pr ON pr.user_id = p.owner_kam_id
        WHERE p.estado = 'proposta'
          AND p.updated_at < (now() - (config.days_threshold || ' days')::interval)
          AND NOT EXISTS (
            SELECT 1 FROM b2b_notifications n 
            WHERE n.related_id = p.id 
              AND n.type = 'alert_proposta' 
              AND n.created_at > (now() - '24 hours'::interval)
              AND n.status != 'dismissed'
          )
      LOOP
        INSERT INTO b2b_notifications (
          type, title, message, user_id, related_id, related_type, priority, channels
        ) VALUES (
          'alert_proposta',
          'Proposta Parada',
          'A proposta para "' || partner_record.nome || '" está parada há ' || config.days_threshold || ' dias',
          partner_record.kam_user_id,
          partner_record.id,
          'partner',
          config.priority,
          config.channels
        ) RETURNING id INTO notification_id;
        
        INSERT INTO b2b_alert_metrics (notification_id, metric_type) 
        VALUES (notification_id, 'generated');
        
        alert_count := alert_count + 1;
      END LOOP;
    END IF;

    -- Process pos-venda alerts
    IF config.type = 'pos_venda' THEN
      FOR contract_record IN
        SELECT c.*, pr.nome as kam_nome, pr.user_id as kam_user_id,
               COALESCE(c.nome_empresa, p.nome, 'Cliente Direto') as cliente_nome
        FROM b2b_contratos c
        LEFT JOIN b2b_parceiros p ON p.id = c.id_parceiro
        JOIN profiles pr ON pr.user_id = c.id_kam
        WHERE c.estado = 'ganho'
          AND c.updated_at < (now() - (config.days_threshold || ' days')::interval)
          AND NOT EXISTS (
            SELECT 1 FROM b2b_notifications n 
            WHERE n.related_id = c.id 
              AND n.type = 'lembrete_pos_venda' 
              AND n.created_at > (now() - '90 days'::interval)
          )
      LOOP
        INSERT INTO b2b_notifications (
          type, title, message, user_id, related_id, related_type, priority, channels
        ) VALUES (
          'lembrete_pos_venda',
          'Pós-Venda: ' || contract_record.cliente_nome,
          'Contactar cliente "' || contract_record.cliente_nome || '" para follow-up pós-venda (' || config.days_threshold || ' dias após ganho)',
          contract_record.kam_user_id,
          contract_record.id,
          'contract',
          config.priority,
          config.channels
        ) RETURNING id INTO notification_id;
        
        INSERT INTO b2b_alert_metrics (notification_id, metric_type) 
        VALUES (notification_id, 'generated');
        
        alert_count := alert_count + 1;
      END LOOP;
    END IF;

    -- Process reabordagem alerts
    IF config.type = 'reabordagem' THEN
      FOR contract_record IN
        SELECT c.*, pr.nome as kam_nome, pr.user_id as kam_user_id,
               COALESCE(c.nome_empresa, p.nome, 'Cliente Direto') as cliente_nome
        FROM b2b_contratos c
        LEFT JOIN b2b_parceiros p ON p.id = c.id_parceiro
        JOIN profiles pr ON pr.user_id = c.id_kam
        WHERE c.estado = 'perdido'
          AND c.updated_at < (now() - (config.days_threshold || ' days')::interval)
          AND NOT EXISTS (
            SELECT 1 FROM b2b_notifications n 
            WHERE n.related_id = c.id 
              AND n.type = 'lembrete_reabordagem' 
              AND n.created_at > (now() - '180 days'::interval)
          )
      LOOP
        INSERT INTO b2b_notifications (
          type, title, message, user_id, related_id, related_type, priority, channels
        ) VALUES (
          'lembrete_reabordagem',
          'Reabordagem: ' || contract_record.cliente_nome,
          'Considerar reabordar cliente "' || contract_record.cliente_nome || '" (' || config.days_threshold || ' dias após perda)',
          contract_record.kam_user_id,
          contract_record.id,
          'contract',
          config.priority,
          config.channels
        ) RETURNING id INTO notification_id;
        
        INSERT INTO b2b_alert_metrics (notification_id, metric_type) 
        VALUES (notification_id, 'generated');
        
        alert_count := alert_count + 1;
      END LOOP;
    END IF;
  END LOOP;

  RETURN alert_count;
END;
$$;

-- Function to mark notification as acted upon
CREATE OR REPLACE FUNCTION public.mark_notification_action(
  notification_id UUID,
  action_type TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE b2b_notifications 
  SET 
    status = 'acted',
    action_taken_at = now(),
    action_type = mark_notification_action.action_type,
    updated_at = now()
  WHERE id = notification_id AND user_id = auth.uid();
  
  -- Create acted metric
  INSERT INTO b2b_alert_metrics (notification_id, metric_type, metadata) 
  VALUES (notification_id, 'acted', jsonb_build_object('action_type', action_type));
  
  RETURN FOUND;
END;
$$;