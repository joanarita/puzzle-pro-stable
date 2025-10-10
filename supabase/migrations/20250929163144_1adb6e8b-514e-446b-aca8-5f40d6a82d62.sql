-- Create a test notification manually to make the banner visible
INSERT INTO b2b_notifications (
  type, title, message, user_id, related_id, related_type, priority,
  metadata, channels, status
) VALUES (
  'activity_due_soon',
  'Atividade a Vencer',
  'A atividade "teste" vence amanhã',
  '3339e4fc-efe2-4f99-a604-6acf7da1572b',
  '32ae868b-6707-4c79-a43c-a19b1181419b',
  'activity',
  'normal',
  jsonb_build_object(
    'due_date', CURRENT_DATE + INTERVAL '1 day',
    'deal_id', 'a3b47ae8-3799-433a-96be-41ccf0512fec',
    'days_until_due', 1
  ),
  '["in_app"]'::jsonb,
  'unread'
);