-- Tabela de auditoria de dados inválidos
create table if not exists auditoria_dados_invalidos (
  id uuid primary key default gen_random_uuid(),
  tabela text not null,
  coluna text not null,
  registro_id uuid,
  problema text not null,
  encontrado_em timestamp with time zone default now(),
  resolvido boolean default false,
  resolvido_em timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table auditoria_dados_invalidos enable row level security;

-- RLS policies
create policy "Direção pode ver auditoria de dados"
  on auditoria_dados_invalidos for select
  using (
    exists (
      select 1 from profiles
      where profiles.user_id = auth.uid()
      and profiles.role = 'direcao'
    )
  );

create policy "Sistema pode inserir auditoria de dados"
  on auditoria_dados_invalidos for insert
  with check (true);

create policy "Sistema pode atualizar auditoria de dados"
  on auditoria_dados_invalidos for update
  using (true);

-- Função de verificação de dados inválidos
create or replace function verificar_dados_invalidos()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_temp integer;
begin
  -- Limpar registos antigos não resolvidos (older than 7 days)
  delete from auditoria_dados_invalidos
  where resolvido = false
  and encontrado_em < now() - interval '7 days';

  -- Missões: datas inválidas (strings vazias)
  insert into auditoria_dados_invalidos (tabela, coluna, registro_id, problema)
  select 'missoes_estrategicas', 'data_inicio', id, 'Data início é uma string vazia'
  from missoes_estrategicas
  where data_inicio::text = ''
  and not exists (
    select 1 from auditoria_dados_invalidos a
    where a.tabela = 'missoes_estrategicas'
    and a.coluna = 'data_inicio'
    and a.registro_id = missoes_estrategicas.id
    and a.resolvido = false
  );
  get diagnostics v_temp = row_count;
  v_count := v_count + v_temp;

  insert into auditoria_dados_invalidos (tabela, coluna, registro_id, problema)
  select 'missoes_estrategicas', 'data_fim', id, 'Data fim é uma string vazia'
  from missoes_estrategicas
  where data_fim::text = ''
  and not exists (
    select 1 from auditoria_dados_invalidos a
    where a.tabela = 'missoes_estrategicas'
    and a.coluna = 'data_fim'
    and a.registro_id = missoes_estrategicas.id
    and a.resolvido = false
  );
  get diagnostics v_temp = row_count;
  v_count := v_count + v_temp;

  -- Campanhas: datas inválidas
  insert into auditoria_dados_invalidos (tabela, coluna, registro_id, problema)
  select 'campanhas', 'data_inicio', id, 'Data início é uma string vazia'
  from campanhas
  where data_inicio::text = ''
  and not exists (
    select 1 from auditoria_dados_invalidos a
    where a.tabela = 'campanhas'
    and a.coluna = 'data_inicio'
    and a.registro_id = campanhas.id
    and a.resolvido = false
  );
  get diagnostics v_temp = row_count;
  v_count := v_count + v_temp;

  insert into auditoria_dados_invalidos (tabela, coluna, registro_id, problema)
  select 'campanhas', 'data_fim', id, 'Data fim é uma string vazia'
  from campanhas
  where data_fim::text = ''
  and not exists (
    select 1 from auditoria_dados_invalidos a
    where a.tabela = 'campanhas'
    and a.coluna = 'data_fim'
    and a.registro_id = campanhas.id
    and a.resolvido = false
  );
  get diagnostics v_temp = row_count;
  v_count := v_count + v_temp;

  -- Perfis: nomes vazios
  insert into auditoria_dados_invalidos (tabela, coluna, registro_id, problema)
  select 'profiles', 'nome', id, 'Nome está vazio'
  from profiles
  where nome = ''
  and not exists (
    select 1 from auditoria_dados_invalidos a
    where a.tabela = 'profiles'
    and a.coluna = 'nome'
    and a.registro_id = profiles.id
    and a.resolvido = false
  );
  get diagnostics v_temp = row_count;
  v_count := v_count + v_temp;

  return v_count;
end;
$$;

-- Função de correção automática
create or replace function corrigir_dados_invalidos()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_missoes_data_inicio integer := 0;
  v_missoes_data_fim integer := 0;
  v_campanhas_data_inicio integer := 0;
  v_campanhas_data_fim integer := 0;
  v_profiles_nome integer := 0;
  v_result jsonb;
begin
  -- Corrigir datas inválidas em missões
  update missoes_estrategicas
  set data_inicio = null
  where data_inicio::text = '';
  get diagnostics v_missoes_data_inicio = row_count;

  update missoes_estrategicas
  set data_fim = null
  where data_fim::text = '';
  get diagnostics v_missoes_data_fim = row_count;

  -- Corrigir datas inválidas em campanhas
  update campanhas
  set data_inicio = null
  where data_inicio::text = '';
  get diagnostics v_campanhas_data_inicio = row_count;

  update campanhas
  set data_fim = null
  where data_fim::text = '';
  get diagnostics v_campanhas_data_fim = row_count;

  -- Corrigir nomes vazios em perfis
  update profiles
  set nome = 'Utilizador Sem Nome'
  where nome = '';
  get diagnostics v_profiles_nome = row_count;

  -- Marcar problemas como resolvidos
  update auditoria_dados_invalidos
  set resolvido = true, resolvido_em = now()
  where resolvido = false;

  -- Retornar estatísticas
  v_result := jsonb_build_object(
    'missoes_data_inicio_corrigidas', v_missoes_data_inicio,
    'missoes_data_fim_corrigidas', v_missoes_data_fim,
    'campanhas_data_inicio_corrigidas', v_campanhas_data_inicio,
    'campanhas_data_fim_corrigidas', v_campanhas_data_fim,
    'profiles_nome_corrigidos', v_profiles_nome,
    'total_corrigidos', v_missoes_data_inicio + v_missoes_data_fim + v_campanhas_data_inicio + v_campanhas_data_fim + v_profiles_nome
  );

  return v_result;
end;
$$;

-- Remover cron jobs se existirem
do $$
begin
  perform cron.unschedule('hourly-data-audit');
exception when others then
  null;
end $$;

do $$
begin
  perform cron.unschedule('daily-data-correction');
exception when others then
  null;
end $$;

-- Criar cron job para verificação horária
select cron.schedule(
  'hourly-data-audit',
  '0 * * * *',
  'select verificar_dados_invalidos();'
);

-- Criar cron job para correção diária
select cron.schedule(
  'daily-data-correction',
  '0 3 * * *',
  'select corrigir_dados_invalidos();'
);