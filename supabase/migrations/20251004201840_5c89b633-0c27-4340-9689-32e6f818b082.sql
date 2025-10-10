-- 3.1 Comercial/KAM – cards topo + listas (tarefas + notificações)
create or replace function alerts_resumo_user(p_user uuid)
returns table(pendentes int, vencidas int, a_vencer int) 
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with base as (
    select estado, due_at
    from alerts
    where nivel = 'comercial'
      and (assigned_user_id = p_user or assigned_user_id is null)
      and (tipo = 'tarefa' or tipo = 'alerta')
  )
  select
    coalesce(sum((estado in ('pendente','em_progresso'))::int) filter (where due_at is null or due_at >= now()), 0)::int as pendentes,
    coalesce(sum((estado in ('pendente','em_progresso'))::int) filter (where due_at < now()), 0)::int as vencidas,
    coalesce(sum((estado in ('pendente','em_progresso'))::int) filter (where due_at between now() and now()+ interval '72 hours'), 0)::int as a_vencer
  from base;
end;
$$;

create or replace function alerts_lista_user(p_user uuid, p_tipo alert_tipo)
returns setof alerts 
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select *
  from alerts
  where nivel = 'comercial'
    and tipo = p_tipo
    and (assigned_user_id = p_user or assigned_user_id is null)
  order by coalesce(due_at, created_at) asc;
end;
$$;

-- 3.2 Coordenação – agregados por equipa/loja
create or replace function alerts_resumo_loja(p_loja uuid)
returns table(alertas_equipa int, tarefas_vencidas int, colaboradores_em_alerta int) 
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with a as (
    select * from alerts
    where (loja_id = p_loja or p_loja is null)
      and nivel in ('coordenacao','comercial')
  )
  select
    coalesce(count(*) filter (where tipo='alerta' and estado in ('pendente','em_progresso')), 0)::int as alertas_equipa,
    coalesce(count(*) filter (where tipo='tarefa' and estado='vencido'), 0)::int as tarefas_vencidas,
    coalesce(count(*) filter (where tipo='alerta' and prioridade in ('alta','critica')), 0)::int as colaboradores_em_alerta
  from a;
end;
$$;

create or replace function alerts_lista_agregada_loja(p_loja uuid)
returns table(id uuid, titulo text, prioridade alert_prioridade, total bigint, exemplo text) 
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select min(alerts.id) as id,
         alerts.titulo,
         max(alerts.prioridade) as prioridade,
         count(*) as total,
         min(alerts.descricao) as exemplo
  from alerts
  where (loja_id = p_loja or p_loja is null)
    and nivel in ('coordenacao','comercial')
  group by alerts.titulo
  order by max(alerts.prioridade) desc, count(*) desc;
end;
$$;

-- 3.3 Direção – visão global
create or replace function alerts_globais()
returns table(ativos int, alta int, escalados int, resolvidos int) 
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select
    coalesce(count(*) filter (where estado in ('pendente','em_progresso','vencido')), 0)::int as ativos,
    coalesce(count(*) filter (where prioridade in ('alta','critica') and estado in ('pendente','em_progresso','vencido')), 0)::int as alta,
    0 as escalados, -- (se tiveres tabela de escalamento, liga aqui)
    coalesce(count(*) filter (where estado='concluido'), 0)::int as resolvidos
  from alerts
  where nivel in ('coordenacao','direcao');
end;
$$;