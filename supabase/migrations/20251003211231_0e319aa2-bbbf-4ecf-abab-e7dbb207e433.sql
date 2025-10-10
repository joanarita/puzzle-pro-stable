-- Função para recuperar canal realtime de uma tabela
create or replace function recuperar_realtime(tabela text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  comando text;
begin
  comando := format('alter publication supabase_realtime add table %I;', tabela);
  execute comando;
  return '🔄 Canal realtime recriado às ' || to_char(now(), 'HH24:MI');
exception
  when others then
    return '⚠️ Erro ao recriar canal realtime';
end;
$$;

-- Função melhorada de validação com auto-recuperação
create or replace function validar_e_recuperar_sincronizacao()
returns table (
  tabela text,
  total_eventos bigint,
  ultima_atualizacao timestamp,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select 
    a.tabela,
    count(*) as total_eventos,
    max(a.recebido_em) as ultima_atualizacao,
    case 
      when max(a.recebido_em) > now() - interval '5 minutes'
      then '✅ Em tempo real'
      else recuperar_realtime(a.tabela)
    end as status
  from auditoria_realtime a
  where date(a.recebido_em) = current_date
  group by a.tabela
  
  union all
  
  -- Incluir tabelas que não tiveram eventos hoje
  select 
    t.table_name as tabela,
    0::bigint as total_eventos,
    null::timestamp as ultima_atualizacao,
    case
      when exists (
        select 1 from auditoria_realtime a2
        where a2.tabela = t.table_name
        and a2.recebido_em > now() - interval '24 hours'
      )
      then '⚠️ Sem eventos hoje'
      else recuperar_realtime(t.table_name)
    end as status
  from (
    values 
      ('b2b_contratos'),
      ('registos_diarios'),
      ('missoes_estrategicas'),
      ('campanhas'),
      ('conquistas'),
      ('clube_premium_extras'),
      ('missoes_progresso'),
      ('campanhas_progresso')
  ) as t(table_name)
  where not exists (
    select 1 from auditoria_realtime a
    where a.tabela = t.table_name
    and date(a.recebido_em) = current_date
  );
end;
$$;

-- Atualizar o cron job para executar a cada hora
select cron.unschedule('daily-sync-validation');

select cron.schedule(
  'hourly-sync-validation',
  '0 * * * *', -- A cada hora
  $$
  select
    net.http_post(
      url:='https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/validate-sync',
      headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4a2ZxemVwamZzeXV5aGNvdXl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MTE2MjcsImV4cCI6MjA3NDM4NzYyN30.TrYSb5PWNbZqGHECJJ2qPnw9UvmJ5OjjMTnQNx_6t-g"}'::jsonb,
      body:=concat('{"time": "', now(), '"}')::jsonb
    ) as request_id;
  $$
);