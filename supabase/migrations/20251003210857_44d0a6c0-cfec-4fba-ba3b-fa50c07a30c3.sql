-- Ativar extensões necessárias
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Criar job diário para verificação de sincronização (08:00 UTC)
select cron.schedule(
  'daily-sync-validation',
  '0 8 * * *',
  $$
  select
    net.http_post(
      url:='https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/validate-sync',
      headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4a2ZxemVwamZzeXV5aGNvdXl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MTE2MjcsImV4cCI6MjA3NDM4NzYyN30.TrYSb5PWNbZqGHECJJ2qPnw9UvmJ5OjjMTnQNx_6t-g"}'::jsonb,
      body:=concat('{"time": "', now(), '"}')::jsonb
    ) as request_id;
  $$
);