-- Function to get active missions for a user
create or replace function public.missoes_ativas(p_user_id uuid)
returns table (
  id uuid,
  titulo text,
  descricao text,
  tipo text,
  meta_valor numeric,
  recompensa_tipo text,
  recompensa_valor numeric,
  progresso numeric,
  concluida boolean,
  data_inicio date,
  data_fim date
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_role text;
  v_user_loja_id uuid;
begin
  -- Get user role and store
  select p.role, p.loja_id 
  into v_user_role, v_user_loja_id
  from public.profiles p
  where p.user_id = p_user_id;

  return query
  select 
    m.id, 
    m.titulo, 
    m.descricao, 
    m.tipo,
    m.meta_valor,
    m.recompensa_tipo,
    m.recompensa_valor,
    coalesce(mp.progresso, 0) as progresso,
    coalesce(mp.concluida, false) as concluida,
    m.data_inicio,
    m.data_fim
  from public.missoes m
  left join public.missoes_progresso mp 
    on mp.missao_id = m.id 
    and mp.user_id = p_user_id
  where m.ativa = true
    and (
      m.publico_alvo = 'todos' 
      or m.publico_alvo = v_user_role
    )
    and (
      m.loja_id is null 
      or m.loja_id = v_user_loja_id
    )
    and (
      m.data_inicio is null 
      or m.data_inicio <= current_date
    )
    and (
      m.data_fim is null 
      or m.data_fim >= current_date
    )
  order by m.created_at desc;
end;
$$;

-- Function to get active campaigns for a user
create or replace function public.campanhas_ativas(p_user_id uuid)
returns table (
  id uuid,
  titulo text,
  descricao text,
  tipo text,
  meta_valor numeric,
  criterio_vitoria text,
  progresso numeric,
  concluida boolean,
  data_inicio date,
  data_fim date
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_role text;
  v_user_loja_id uuid;
begin
  -- Get user role and store
  select p.role, p.loja_id 
  into v_user_role, v_user_loja_id
  from public.profiles p
  where p.user_id = p_user_id;

  return query
  select 
    c.id, 
    c.titulo, 
    c.descricao, 
    c.tipo, 
    c.meta_valor,
    c.criterio_vitoria,
    coalesce(cp.progresso, 0) as progresso,
    coalesce(cp.concluida, false) as concluida,
    c.data_inicio,
    c.data_fim
  from public.campanhas c
  left join public.campanhas_progresso cp 
    on cp.campanha_id = c.id 
    and cp.user_id = p_user_id
  where c.ativa = true
    and (
      c.publico_alvo = 'todos' 
      or c.publico_alvo = v_user_role
    )
    and (
      c.loja_id is null 
      or c.loja_id = v_user_loja_id
    )
    and (
      c.data_inicio is null 
      or c.data_inicio <= current_date
    )
    and (
      c.data_fim is null 
      or c.data_fim >= current_date
    )
  order by c.created_at desc;
end;
$$;

-- Function to update mission progress
create or replace function public.atualizar_progresso_missao(
  p_user_id uuid,
  p_missao_id uuid,
  p_progresso numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta_valor numeric;
  v_concluida boolean;
begin
  -- Get mission target value
  select meta_valor into v_meta_valor
  from public.missoes
  where id = p_missao_id;

  -- Check if mission is completed
  v_concluida := p_progresso >= v_meta_valor;

  -- Insert or update progress
  insert into public.missoes_progresso (missao_id, user_id, progresso, concluida, data_conclusao)
  values (p_missao_id, p_user_id, p_progresso, v_concluida, 
          case when v_concluida then now() else null end)
  on conflict (missao_id, user_id) 
  do update set 
    progresso = p_progresso,
    concluida = v_concluida,
    data_conclusao = case 
      when v_concluida and missoes_progresso.data_conclusao is null 
      then now() 
      else missoes_progresso.data_conclusao 
    end,
    updated_at = now();
end;
$$;

-- Function to update campaign progress
create or replace function public.atualizar_progresso_campanha(
  p_user_id uuid,
  p_campanha_id uuid,
  p_progresso numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta_valor numeric;
  v_concluida boolean;
begin
  -- Get campaign target value
  select meta_valor into v_meta_valor
  from public.campanhas
  where id = p_campanha_id;

  -- Check if campaign is completed
  v_concluida := p_progresso >= v_meta_valor;

  -- Insert or update progress
  insert into public.campanhas_progresso (campanha_id, user_id, progresso, concluida, data_conclusao)
  values (p_campanha_id, p_user_id, p_progresso, v_concluida,
          case when v_concluida then now() else null end)
  on conflict (campanha_id, user_id) 
  do update set 
    progresso = p_progresso,
    concluida = v_concluida,
    data_conclusao = case 
      when v_concluida and campanhas_progresso.data_conclusao is null 
      then now() 
      else campanhas_progresso.data_conclusao 
    end,
    updated_at = now();
end;
$$;

-- Function to get mission leaderboard (for competitive campaigns)
create or replace function public.missao_leaderboard(p_missao_id uuid)
returns table (
  user_id uuid,
  user_name text,
  progresso numeric,
  concluida boolean,
  posicao integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select 
    mp.user_id,
    p.nome as user_name,
    mp.progresso,
    mp.concluida,
    row_number() over (order by mp.progresso desc, mp.updated_at asc)::integer as posicao
  from public.missoes_progresso mp
  join public.profiles p on p.user_id = mp.user_id
  where mp.missao_id = p_missao_id
  order by mp.progresso desc, mp.updated_at asc;
end;
$$;

-- Function to get campaign leaderboard
create or replace function public.campanha_leaderboard(p_campanha_id uuid)
returns table (
  user_id uuid,
  user_name text,
  progresso numeric,
  concluida boolean,
  posicao integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select 
    cp.user_id,
    p.nome as user_name,
    cp.progresso,
    cp.concluida,
    row_number() over (order by cp.progresso desc, cp.updated_at asc)::integer as posicao
  from public.campanhas_progresso cp
  join public.profiles p on p.user_id = cp.user_id
  where cp.campanha_id = p_campanha_id
  order by cp.progresso desc, cp.updated_at asc;
end;
$$;