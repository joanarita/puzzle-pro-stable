-- Create notification types for B2B Activities
-- Add telegram-related fields to b2b_notifications
ALTER TABLE b2b_notifications ADD COLUMN IF NOT EXISTS telegram_sent_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE b2b_notifications ADD COLUMN IF NOT EXISTS telegram_status TEXT DEFAULT 'pending';

-- Create function to send activity notifications
CREATE OR REPLACE FUNCTION public.send_activity_notification(
  activity_id_param UUID,
  notification_type_param TEXT,
  priority_param TEXT DEFAULT 'normal'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_record RECORD;
  notification_id UUID;
  notification_title TEXT;
  notification_message TEXT;
  target_user_id UUID;
  channels_array JSONB;
BEGIN
  -- Get activity details
  SELECT 
    a.*,
    p.nome as partner_name,
    c.nome_empresa as contract_name,
    assigned_profile.nome as assigned_user_name,
    assigned_profile.user_id as assigned_user_id
  INTO activity_record
  FROM b2b_activities a
  LEFT JOIN b2b_parceiros p ON a.deal_type = 'partner' AND a.deal_id = p.id
  LEFT JOIN b2b_contratos c ON a.deal_type = 'direct' AND a.deal_id = c.id
  LEFT JOIN profiles assigned_profile ON a.assigned_to = assigned_profile.user_id
  WHERE a.id = activity_id_param;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Activity not found: %', activity_id_param;
  END IF;

  -- Determine target user
  target_user_id := COALESCE(activity_record.assigned_to, activity_record.temporary_assigned_to);
  
  -- Set channels based on priority
  IF priority_param = 'high' THEN
    channels_array := '["in_app", "email", "telegram"]'::jsonb;
  ELSE
    channels_array := '["in_app", "email"]'::jsonb;
  END IF;

  -- Generate notification content based on type
  CASE notification_type_param
    WHEN 'activity_assigned' THEN
      notification_title := 'Nova Atividade Atribuída';
      notification_message := 'Atividade "' || activity_record.title || '" foi atribuída a si';
      
    WHEN 'activity_due_soon' THEN
      notification_title := 'Atividade Expira em Breve';
      notification_message := 'A atividade "' || activity_record.title || '" expira em menos de 48h (' || 
                             TO_CHAR(activity_record.due_date, 'DD/MM/YYYY') || ')';
      
    WHEN 'activity_overdue' THEN
      notification_title := 'Atividade Atrasada';
      notification_message := 'A atividade "' || activity_record.title || '" está atrasada desde ' ||
                             TO_CHAR(activity_record.due_date, 'DD/MM/YYYY');
      
    WHEN 'activity_paused' THEN
      notification_title := 'Atividade Pausada';
      notification_message := 'A atividade "' || activity_record.title || '" foi pausada devido a substituição KAM';
      
    WHEN 'activity_resumed' THEN
      notification_title := 'Atividade Retomada';
      notification_message := 'A atividade "' || activity_record.title || '" foi retomada após substituição';
      
    WHEN 'activity_transferred' THEN
      notification_title := 'Atividade Transferida';
      notification_message := 'A atividade "' || activity_record.title || '" foi transferida para si temporariamente';
      
    ELSE
      notification_title := 'Notificação de Atividade';
      notification_message := 'Atualização na atividade "' || activity_record.title || '"';
  END CASE;

  -- Create notification
  INSERT INTO b2b_notifications (
    type, title, message, user_id, related_id, related_type,
    priority, channels, metadata
  ) VALUES (
    notification_type_param,
    notification_title,
    notification_message,
    target_user_id,
    activity_id_param,
    'activity',
    priority_param,
    channels_array,
    jsonb_build_object(
      'activity_id', activity_record.id,
      'activity_title', activity_record.title,
      'deal_type', activity_record.deal_type,
      'deal_id', activity_record.deal_id,
      'partner_name', activity_record.partner_name,
      'contract_name', activity_record.contract_name,
      'due_date', activity_record.due_date
    )
  ) RETURNING id INTO notification_id;

  RETURN notification_id;
END;
$$;

-- Create trigger function for activity changes
CREATE OR REPLACE FUNCTION public.handle_activity_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  notification_id UUID;
  hours_until_due INTEGER;
BEGIN
  -- Handle INSERT (new activity assigned)
  IF TG_OP = 'INSERT' THEN
    -- Send assignment notification
    SELECT public.send_activity_notification(
      NEW.id,
      'activity_assigned',
      'normal'
    ) INTO notification_id;
    
    RETURN NEW;
  END IF;

  -- Handle UPDATE
  IF TG_OP = 'UPDATE' THEN
    -- Check if assigned_to changed (activity transferred)
    IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to AND NEW.assigned_to IS NOT NULL THEN
      SELECT public.send_activity_notification(
        NEW.id,
        'activity_assigned',
        'normal'
      ) INTO notification_id;
    END IF;
    
    -- Check if temporary_assigned_to changed
    IF OLD.temporary_assigned_to IS DISTINCT FROM NEW.temporary_assigned_to AND NEW.temporary_assigned_to IS NOT NULL THEN
      SELECT public.send_activity_notification(
        NEW.id,
        'activity_transferred',
        'high'
      ) INTO notification_id;
    END IF;
    
    -- Check if activity was paused
    IF OLD.is_paused = false AND NEW.is_paused = true THEN
      SELECT public.send_activity_notification(
        NEW.id,
        'activity_paused',
        'normal'
      ) INTO notification_id;
    END IF;
    
    -- Check if activity was resumed
    IF OLD.is_paused = true AND NEW.is_paused = false THEN
      SELECT public.send_activity_notification(
        NEW.id,
        'activity_resumed',
        'normal'
      ) INTO notification_id;
    END IF;
    
    RETURN NEW;
  END IF;

  RETURN NULL;
END;
$$;

-- Create trigger for activity notifications
DROP TRIGGER IF EXISTS trigger_activity_notifications ON b2b_activities;
CREATE TRIGGER trigger_activity_notifications
  AFTER INSERT OR UPDATE ON b2b_activities
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_activity_notifications();

-- Create function to check and create due date notifications
CREATE OR REPLACE FUNCTION public.process_activity_due_notifications()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_record RECORD;
  notification_count INTEGER := 0;
  notification_id UUID;
BEGIN
  -- Check for activities due soon (48h window)
  FOR activity_record IN
    SELECT a.*
    FROM b2b_activities a
    WHERE a.status = 'pendente'
      AND a.due_date > now()
      AND a.due_date <= (now() + INTERVAL '48 hours')
      AND NOT EXISTS (
        SELECT 1 FROM b2b_notifications n
        WHERE n.related_id = a.id
          AND n.type = 'activity_due_soon'
          AND n.created_at > (now() - INTERVAL '24 hours')
      )
  LOOP
    SELECT public.send_activity_notification(
      activity_record.id,
      'activity_due_soon',
      'high'
    ) INTO notification_id;
    
    notification_count := notification_count + 1;
  END LOOP;

  -- Check for overdue activities
  FOR activity_record IN
    SELECT a.*
    FROM b2b_activities a
    WHERE a.status = 'pendente'
      AND a.due_date < now()
      AND NOT EXISTS (
        SELECT 1 FROM b2b_notifications n
        WHERE n.related_id = a.id
          AND n.type = 'activity_overdue'
          AND n.created_at > (now() - INTERVAL '24 hours')
      )
  LOOP
    SELECT public.send_activity_notification(
      activity_record.id,
      'activity_overdue',
      'high'
    ) INTO notification_id;
    
    notification_count := notification_count + 1;
  END LOOP;

  RETURN notification_count;
END;
$$;

-- Create function to get activity statistics for coordination
CREATE OR REPLACE FUNCTION public.get_activity_stats_by_kam()
RETURNS TABLE (
  kam_id UUID,
  kam_name TEXT,
  total_activities INTEGER,
  pending_activities INTEGER,
  overdue_activities INTEGER,
  due_soon_activities INTEGER,
  completion_rate NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.user_id as kam_id,
    p.nome as kam_name,
    COUNT(a.id)::INTEGER as total_activities,
    COUNT(CASE WHEN a.status = 'pendente' THEN 1 END)::INTEGER as pending_activities,
    COUNT(CASE WHEN a.status = 'pendente' AND a.due_date < now() THEN 1 END)::INTEGER as overdue_activities,
    COUNT(CASE WHEN a.status = 'pendente' AND a.due_date > now() AND a.due_date <= (now() + INTERVAL '48 hours') THEN 1 END)::INTEGER as due_soon_activities,
    CASE 
      WHEN COUNT(a.id) > 0 THEN
        ROUND((COUNT(CASE WHEN a.status = 'concluida' THEN 1 END)::NUMERIC / COUNT(a.id)::NUMERIC) * 100, 2)
      ELSE 0
    END as completion_rate
  FROM profiles p
  LEFT JOIN b2b_activities a ON (a.assigned_to = p.user_id OR a.temporary_assigned_to = p.user_id)
  WHERE p.role = 'kam' AND p.estado = 'ativo'
  GROUP BY p.user_id, p.nome
  ORDER BY overdue_activities DESC, pending_activities DESC;
END;
$$;