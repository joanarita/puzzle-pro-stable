-- Assign the existing activity to the active KAM
UPDATE b2b_activities 
SET assigned_to = '3339e4fc-efe2-4f99-a604-6acf7da1572b',
    due_date = CURRENT_DATE + INTERVAL '1 day' -- Make it due tomorrow for testing
WHERE id = '32ae868b-6707-4c79-a43c-a19b1181419b';

-- Create the RPC function to process activity due notifications
CREATE OR REPLACE FUNCTION process_activity_due_notifications()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  notification_count INTEGER := 0;
  activity_record RECORD;
BEGIN
  -- Process overdue activities
  FOR activity_record IN
    SELECT a.*, p.nome as kam_nome, p.user_id as kam_user_id
    FROM b2b_activities a
    JOIN profiles p ON p.user_id = a.assigned_to
    WHERE a.due_date < CURRENT_DATE
      AND a.status = 'pendente'
      AND NOT EXISTS (
        SELECT 1 FROM b2b_notifications n
        WHERE n.related_id = a.id
          AND n.type = 'activity_overdue'
          AND n.created_at > (now() - INTERVAL '24 hours')
          AND n.status != 'dismissed'
      )
  LOOP
    INSERT INTO b2b_notifications (
      type, title, message, user_id, related_id, related_type, priority, 
      metadata, channels
    ) VALUES (
      'activity_overdue',
      'Atividade em Atraso',
      'A atividade "' || activity_record.title || '" está em atraso desde ' || 
      TO_CHAR(activity_record.due_date, 'DD/MM/YYYY'),
      activity_record.kam_user_id,
      activity_record.id,
      'activity',
      'high',
      jsonb_build_object(
        'due_date', activity_record.due_date,
        'deal_id', activity_record.deal_id,
        'days_overdue', CURRENT_DATE - activity_record.due_date
      ),
      '["in_app", "telegram"]'::jsonb
    );
    notification_count := notification_count + 1;
  END LOOP;

  -- Process activities due soon (within 2 days)
  FOR activity_record IN
    SELECT a.*, p.nome as kam_nome, p.user_id as kam_user_id
    FROM b2b_activities a
    JOIN profiles p ON p.user_id = a.assigned_to
    WHERE a.due_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '2 days')
      AND a.status = 'pendente'
      AND NOT EXISTS (
        SELECT 1 FROM b2b_notifications n
        WHERE n.related_id = a.id
          AND n.type = 'activity_due_soon'
          AND n.created_at > (now() - INTERVAL '24 hours')
          AND n.status != 'dismissed'
      )
  LOOP
    INSERT INTO b2b_notifications (
      type, title, message, user_id, related_id, related_type, priority,
      metadata, channels
    ) VALUES (
      'activity_due_soon',
      'Atividade a Vencer',
      'A atividade "' || activity_record.title || '" vence em ' || 
      TO_CHAR(activity_record.due_date, 'DD/MM/YYYY'),
      activity_record.kam_user_id,
      activity_record.id,
      'activity',
      'normal',
      jsonb_build_object(
        'due_date', activity_record.due_date,
        'deal_id', activity_record.deal_id,
        'days_until_due', activity_record.due_date - CURRENT_DATE
      ),
      '["in_app"]'::jsonb
    );
    notification_count := notification_count + 1;
  END LOOP;

  RETURN notification_count;
END;
$$;

-- Execute the function to generate notifications
SELECT process_activity_due_notifications() as notifications_created;