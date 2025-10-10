-- 1. Ativar realtime nas tabelas críticas
alter publication supabase_realtime add table b2b_contratos;
alter publication supabase_realtime add table registos_diarios;
alter publication supabase_realtime add table missoes_estrategicas;
alter publication supabase_realtime add table campanhas;
alter publication supabase_realtime add table missoes_progresso;
alter publication supabase_realtime add table campanhas_progresso;
alter publication supabase_realtime add table conquistas;
alter publication supabase_realtime add table clube_premium_extras;

-- 2. Função para refresh de missões/campanhas em tempo real
create or replace function refresh_missoes_campanhas(p_user_id uuid)
returns table (
  tipo text,
  id uuid,
  titulo text,
  descricao text,
  meta_valor numeric,
  progresso numeric,
  concluida boolean,
  data_inicio date,
  data_fim date
)
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Missões
  return query
  select 'missao'::text as tipo, m.id, m.titulo, m.descricao, m.meta_valor,
         coalesce(mp.progresso_atual, 0)::numeric, coalesce(mp.concluida, false),
         m.data_inicio, m.data_fim
  from missoes_estrategicas m
  left join missoes_progresso mp on mp.missao_id = m.id and mp.user_id = p_user_id
  where m.ativa = true
    and (m.publico_alvo = 'todos' or m.publico_alvo = (select role from profiles where user_id = p_user_id))
    and (m.loja_id is null or m.loja_id = (select loja_id from profiles where user_id = p_user_id));

  -- Campanhas
  return query
  select 'campanha'::text as tipo, c.id, c.titulo, c.descricao, 
         c.meta_valor::numeric, coalesce(cp.progresso_atual, 0)::numeric, 
         coalesce(cp.concluida, false),
         c.data_inicio, c.data_fim
  from campanhas c
  left join campanhas_progresso cp on cp.campanha_id = c.id and cp.user_id = p_user_id
  where c.ativo = true
    and (c.loja_id is null or c.loja_id = (select loja_id from profiles where user_id = p_user_id));
end;
$$;

-- 3. Função para refresh de progresso em tempo real
create or replace function refresh_progresso(p_user_id uuid)
returns table (
  contratos_mes integer,
  comissao_atual numeric,
  conquistas_mes integer,
  premium_valor numeric
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select 
    (select count(*)::integer 
     from b2b_contratos 
     where id_kam = p_user_id 
     and estado = 'ganho'
     and date_trunc('month', created_at) = date_trunc('month', now()))::integer as contratos_mes,
    
    (select coalesce(sum(comissao_calculada), 0)::numeric 
     from b2b_contratos 
     where id_kam = p_user_id 
     and estado = 'ganho'
     and date_trunc('month', created_at) = date_trunc('month', now()))::numeric as comissao_atual,
    
    (select count(*)::integer 
     from conquistas 
     where user_id = p_user_id 
     and date_trunc('month', created_at) = date_trunc('month', now()))::integer as conquistas_mes,
    
    (select coalesce(sum(valor_extra), 0)::numeric 
     from clube_premium_extras 
     where user_id = p_user_id 
     and ativo = true)::numeric as premium_valor;
end;
$$;