-- Enable pg_cron extension for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create cron job to process activity notifications every 30 minutes
SELECT cron.schedule(
  'process-activity-notifications',
  '*/30 * * * *', -- Every 30 minutes
  $$
  SELECT net.http_post(
    url := 'https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/process-activity-notifications',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4a2ZxemVwamZzeXV5aGNvdXl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MTE2MjcsImV4cCI6MjA3NDM4NzYyN30.TrYSb5PWNbZqGHECJJ2qPnw9UvmJ5OjjMTnQNx_6t-g"}'::jsonb,
    body := '{"source": "cron"}'::jsonb
  ) as request_id;
  $$
);

-- Add telegram fields to profiles table for Telegram integration
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS telegram_username TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notifications_enabled BOOLEAN DEFAULT true;