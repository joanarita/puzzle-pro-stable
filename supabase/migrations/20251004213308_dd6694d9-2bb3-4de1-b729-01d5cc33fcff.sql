-- Create function to check for orphaned data
create or replace function auditoria_dados_orfaos()
returns table(
  categoria text,
  problema text,
  total bigint
) 
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  -- Contratos sem comercial
  select 
    'Contratos'::text as categoria,
    'Contratos sem ligação a comercial'::text as problema,
    count(*) as total
  from contratos 
  where comercial_id is null
  
  union all
  
  -- Missões sem estado
  select 
    'Missões'::text,
    'Missões sem estado definido'::text,
    count(*)
  from missoes_estrategicas 
  where estado is null
  
  union all
  
  -- Alertas sem regra de origem
  select 
    'Alertas'::text,
    'Alertas sem regra de origem'::text,
    count(*)
  from alertas_gerados 
  where regra_id is null 
    and tipo = 'alerta'
  
  union all
  
  -- Sugestões sem autor
  select 
    'Sugestões IA'::text,
    'Sugestões sem autor'::text,
    count(*)
  from ia_sugestoes_b2b 
  where id_kam is null
  
  union all
  
  -- Conquistas sem user
  select 
    'Conquistas'::text,
    'Conquistas sem utilizador'::text,
    count(*)
  from conquistas 
  where user_id is null
  
  union all
  
  -- Atividades B2B sem KAM
  select 
    'Atividades B2B'::text,
    'Atividades sem KAM atribuído'::text,
    count(*)
  from b2b_activities 
  where assigned_to is null
  
  union all
  
  -- Tarefas comerciais sem comercial
  select 
    'Tarefas'::text,
    'Tarefas sem comercial atribuído'::text,
    count(*)
  from tarefas_comerciais 
  where comercial_id is null;
end;
$$;

-- Grant execute permission
grant execute on function auditoria_dados_orfaos() to authenticated;
