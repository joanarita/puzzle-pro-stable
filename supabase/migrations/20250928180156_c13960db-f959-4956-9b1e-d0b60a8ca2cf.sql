-- === util: função de role (usa a tua se já existir) ===
create or replace function app_role()
returns text language sql stable security definer set search_path=public as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true)::jsonb->>'role',''),
    (select role from profiles where user_id = auth.uid())
  );
$$;
grant execute on function app_role() to authenticated;

-- === 1) b2b_parceiros: First add new columns ===
alter table b2b_parceiros
  add column if not exists potencial_estimado_kwh integer,
  add column if not exists contacto_nome text,
  add column if not exists contacto_email text,
  add column if not exists contacto_telefone text,
  add column if not exists owner_kam_id uuid references auth.users(id) on delete set null,
  add column if not exists motivo_perda text;

-- Drop the enum constraint and use text with check constraint instead
alter table b2b_parceiros alter column estado drop default;
alter table b2b_parceiros alter column estado type text;

-- Update existing values
update b2b_parceiros set estado = 'prospeccao' where estado = 'novo';
update b2b_parceiros set estado = 'proposta' where estado = 'negociacao'; 
update b2b_parceiros set estado = 'fechado_ganho' where estado = 'fechado';

-- Add the new check constraint
alter table b2b_parceiros 
  add constraint b2b_parceiros_estado_check 
    check (estado in ('prospeccao','proposta','fechado_ganho','fechado_perdido'));

-- Set default estado for new records
alter table b2b_parceiros 
  alter column estado set default 'prospeccao';

-- trigger: contactos e kWh obrigatórios, motivo_perda quando fechado_perdido
create or replace function trg_b2b_parceiros_validate()
returns trigger language plpgsql as $$
begin
  if coalesce(trim(new.contacto_nome),'') = '' then
    raise exception 'Nome do contacto é obrigatório';
  end if;
  if coalesce(trim(new.contacto_email),'') = '' or new.contacto_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'Email de contacto inválido/obrigatório';
  end if;
  if coalesce(trim(new.contacto_telefone),'') = '' then
    raise exception 'Telefone de contacto é obrigatório';
  end if;
  if new.potencial_estimado_kwh is null or new.potencial_estimado_kwh < 0 then
    raise exception 'Potencial estimado (kWh) é obrigatório e >= 0';
  end if;
  if new.estado = 'fechado_perdido' and coalesce(trim(new.motivo_perda),'') = '' then
    raise exception 'Motivo da perda é obrigatório ao fechar como perdido';
  end if;
  if new.owner_kam_id is null then
    new.owner_kam_id := auth.uid();
  end if;
  return new;
end$$;

drop trigger if exists b2b_parceiros_validate on b2b_parceiros;
create trigger b2b_parceiros_validate
before insert or update on b2b_parceiros
for each row execute function trg_b2b_parceiros_validate();

-- === 2) histórico de reatribuições de parceiro (single) ===
create table if not exists b2b_parceiros_atribuicoes (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references b2b_parceiros(id) on delete cascade,
  de_kam uuid references auth.users(id),
  para_kam uuid not null references auth.users(id),
  motivo text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);

-- === 3) log de transferências de carteira (massivo) ===
create table if not exists b2b_portfolio_transfers (
  id uuid primary key default gen_random_uuid(),
  de_kam uuid not null references auth.users(id),
  para_kam uuid not null references auth.users(id),
  total_parceiros int not null,
  total_contratos int not null,
  motivo text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);

-- === 4) RPC: reatribuir UM parceiro (coordenação) ===
create or replace function b2b_parceiro_reassign(p_parceiro uuid, p_novo_kam uuid, p_motivo text)
returns void language plpgsql security definer set search_path=public as $$
declare v_antigo uuid;
begin
  if app_role() <> 'coordenacao' then
    raise exception 'Apenas Coordenação pode reatribuir parceiro';
  end if;

  select owner_kam_id into v_antigo from b2b_parceiros where id = p_parceiro for update;
  update b2b_parceiros set owner_kam_id = p_novo_kam where id = p_parceiro;

  insert into b2b_parceiros_atribuicoes(parceiro_id, de_kam, para_kam, motivo, created_by)
  values (p_parceiro, v_antigo, p_novo_kam, p_motivo, auth.uid());
end$$;
grant execute on function b2b_parceiro_reassign(uuid, uuid, text) to authenticated;

-- === 5) RPC: transferir CARTEIRA completa de um KAM para outro (coordenação) ===
create or replace function b2b_transfer_portfolio(p_de_kam uuid, p_para_kam uuid, p_motivo text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_count_parceiros int; v_count_contratos int; v_id uuid;
begin
  if app_role() <> 'coordenacao' then
    raise exception 'Apenas Coordenação pode transferir carteira';
  end if;

  -- bloquear registos envolvidos
  perform 1 from b2b_parceiros where owner_kam_id = p_de_kam for update;

  update b2b_parceiros set owner_kam_id = p_para_kam where owner_kam_id = p_de_kam;
  get diagnostics v_count_parceiros = row_count;

  update b2b_contratos set id_kam = p_para_kam where id_kam = p_de_kam;
  get diagnostics v_count_contratos = row_count;

  insert into b2b_portfolio_transfers(de_kam, para_kam, total_parceiros, total_contratos, motivo, created_by)
  values (p_de_kam, p_para_kam, coalesce(v_count_parceiros,0), coalesce(v_count_contratos,0), p_motivo, auth.uid())
  returning id into v_id;

  return v_id;
end$$;
grant execute on function b2b_transfer_portfolio(uuid, uuid, text) to authenticated;

-- === 6) RLS essenciais (ajusta nomes de roles conforme o teu profiles.role) ===
alter table b2b_parceiros enable row level security;
alter table b2b_parceiros_atribuicoes enable row level security;
alter table b2b_portfolio_transfers enable row level security;

-- Drop existing policies first to avoid conflicts
drop policy if exists "KAM can manage own partners" on b2b_parceiros;
drop policy if exists "Coordination full access partners" on b2b_parceiros;
drop policy if exists "Direction read partners" on b2b_parceiros;

-- KAM: vê e edita só a sua carteira
create policy p_b2b_parceiros_select_kam on b2b_parceiros
for select to authenticated using (app_role()='kam' and owner_kam_id = auth.uid());

create policy p_b2b_parceiros_ins_kam on b2b_parceiros
for insert to authenticated with check (app_role()='kam' and owner_kam_id = auth.uid());

create policy p_b2b_parceiros_upd_kam on b2b_parceiros
for update to authenticated
using (app_role()='kam' and owner_kam_id = auth.uid())
with check (app_role()='kam' and owner_kam_id = auth.uid());

-- Coordenação: full (para reatribuir/transferir)
create policy p_b2b_parceiros_all_coord on b2b_parceiros
for all to authenticated using (app_role()='coordenacao') with check (app_role()='coordenacao');

-- Direction: read only
create policy p_b2b_parceiros_read_dir on b2b_parceiros
for select to authenticated using (app_role()='direcao');

-- logs: leitura para coordenação e direção
create policy p_attr_logs_read on b2b_parceiros_atribuicoes
for select to authenticated using (app_role() in ('coordenacao','direcao'));

create policy p_transfer_logs_read on b2b_portfolio_transfers
for select to authenticated using (app_role() in ('coordenacao','direcao'));