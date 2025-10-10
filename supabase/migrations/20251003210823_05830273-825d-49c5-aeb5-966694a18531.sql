-- 1. Tabela de auditoria
create table if not exists auditoria_realtime (
  id uuid primary key default gen_random_uuid(),
  tabela text not null,
  evento text not null,
  registro_id uuid,
  recebido_em timestamp default now(),
  verificado boolean default false
);

-- Enable RLS
alter table auditoria_realtime enable row level security;

-- Policy: apenas coordenação e direção podem ler
create policy "Coordination and Direction can view audit logs"
on auditoria_realtime for select
using (
  exists (
    select 1 from profiles
    where user_id = auth.uid()
    and role in ('coordenacao', 'direcao')
  )
);

-- Policy: sistema pode inserir
create policy "System can insert audit logs"
on auditoria_realtime for insert
with check (true);

-- 2. Função genérica de auditoria
create or replace function log_realtime_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into auditoria_realtime (tabela, evento, registro_id)
  values (TG_TABLE_NAME, TG_OP, coalesce(NEW.id, OLD.id));
  return coalesce(NEW, OLD);
end;
$$;

-- 3. Triggers para tabelas críticas
drop trigger if exists contratos_audit on b2b_contratos;
create trigger contratos_audit 
after insert or update or delete on b2b_contratos
for each row execute function log_realtime_event();

drop trigger if exists registos_diarios_audit on registos_diarios;
create trigger registos_diarios_audit 
after insert or update or delete on registos_diarios
for each row execute function log_realtime_event();

drop trigger if exists missoes_audit on missoes_estrategicas;
create trigger missoes_audit 
after insert or update or delete on missoes_estrategicas
for each row execute function log_realtime_event();

drop trigger if exists campanhas_audit on campanhas;
create trigger campanhas_audit 
after insert or update or delete on campanhas
for each row execute function log_realtime_event();

drop trigger if exists conquistas_audit on conquistas;
create trigger conquistas_audit 
after insert or update or delete on conquistas
for each row execute function log_realtime_event();

drop trigger if exists premium_audit on clube_premium_extras;
create trigger premium_audit 
after insert or update or delete on clube_premium_extras
for each row execute function log_realtime_event();

drop trigger if exists missoes_progresso_audit on missoes_progresso;
create trigger missoes_progresso_audit 
after insert or update or delete on missoes_progresso
for each row execute function log_realtime_event();

drop trigger if exists campanhas_progresso_audit on campanhas_progresso;
create trigger campanhas_progresso_audit 
after insert or update or delete on campanhas_progresso
for each row execute function log_realtime_event();

-- 4. Função de validação automática
create or replace function validar_sincronizacao()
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
      else '⚠️ Falha na sincronização'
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
    '⚠️ Sem eventos hoje' as status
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