-- Criar tabela histórico de registos
create table if not exists registos_historico (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  role text not null,
  tipo_registo text not null check (tipo_registo in ('contrato','at','mgm','parceiro_social','b2b','registo_diario','b2c_task')),
  dados_json jsonb not null,
  data_registo timestamp default now(),
  entidade_id uuid,
  created_at timestamp with time zone default now()
);

-- Índices para performance
create index idx_registos_historico_user on registos_historico(user_id);
create index idx_registos_historico_tipo on registos_historico(tipo_registo);
create index idx_registos_historico_data on registos_historico(data_registo desc);

-- RLS Policies
alter table registos_historico enable row level security;

-- Comercial pode ver próprios registos
create policy "Comercial can view own history"
on registos_historico for select
using (
  user_id = auth.uid() and
  exists (select 1 from profiles where user_id = auth.uid() and role = 'comercial')
);

-- KAM pode ver próprios registos
create policy "KAM can view own history"
on registos_historico for select
using (
  user_id = auth.uid() and
  exists (select 1 from profiles where user_id = auth.uid() and role = 'kam')
);

-- Coordenação pode ver todos registos (simplificado)
create policy "Coordination can view history"
on registos_historico for select
using (
  exists (
    select 1 from profiles p
    where p.user_id = auth.uid() and p.role = 'coordenacao'
  )
);

-- Direção pode ver tudo
create policy "Direction can view all history"
on registos_historico for select
using (
  exists (select 1 from profiles where user_id = auth.uid() and role = 'direcao')
);

-- Sistema pode inserir
create policy "System can insert history"
on registos_historico for insert
with check (true);

-- Função genérica para adicionar ao histórico
create or replace function fn_add_registo_historico()
returns trigger as $$
declare
  v_user_id uuid;
  v_role text;
begin
  -- Determinar user_id baseado na tabela
  v_user_id := coalesce(
    NEW.user_id,
    NEW.comercial_id,
    NEW.kam_id,
    NEW.id_kam,
    NEW.owner_kam_id,
    NEW.created_by
  );
  
  -- Buscar role do utilizador
  select p.role into v_role
  from profiles p
  where p.user_id = v_user_id;
  
  -- Inserir no histórico
  insert into registos_historico (
    user_id, 
    role, 
    tipo_registo, 
    dados_json,
    entidade_id
  )
  values (
    v_user_id,
    coalesce(v_role, 'desconhecido'),
    TG_ARGV[0],
    row_to_json(NEW),
    NEW.id
  );
  
  return NEW;
end;
$$ language plpgsql security definer set search_path = public;

-- Aplicar triggers às tabelas existentes
-- Registos diários
drop trigger if exists trg_hist_registos_diarios on registos_diarios;
create trigger trg_hist_registos_diarios
after insert or update on registos_diarios
for each row execute function fn_add_registo_historico('registo_diario');

-- B2C Tasks
drop trigger if exists trg_hist_b2c_tasks on b2c_tasks;
create trigger trg_hist_b2c_tasks
after insert or update on b2c_tasks
for each row execute function fn_add_registo_historico('b2c_task');

-- Rede MGM
drop trigger if exists trg_hist_mgm on rede_mgm;
create trigger trg_hist_mgm
after insert or update on rede_mgm
for each row execute function fn_add_registo_historico('mgm');

-- B2B Parceiros
drop trigger if exists trg_hist_b2b on b2b_parceiros;
create trigger trg_hist_b2b
after insert or update on b2b_parceiros
for each row execute function fn_add_registo_historico('b2b');

-- B2B Contratos
drop trigger if exists trg_hist_b2b_contratos on b2b_contratos;
create trigger trg_hist_b2b_contratos
after insert or update on b2b_contratos
for each row execute function fn_add_registo_historico('contrato');