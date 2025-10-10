-- Create the cron job for processing activity alerts daily
SELECT cron.schedule(
  'process-activity-alerts-daily',
  '0 9 * * *', -- Daily at 9 AM
  $$
  SELECT
    net.http_post(
        url:='https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/process-activity-alerts',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4a2ZxemVwamZzeXV5aGNvdXl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MTE2MjcsImV4cCI6MjA3NDM4NzYyN30.TrYSb5PWNbZqGHECJJ2qPnw9UvmJ5OjjMTnQNx_6t-g"}'::jsonb,
        body:=concat('{"scheduled": true, "time": "', now(), '"}')::jsonb
    ) as request_id;
  $$
);