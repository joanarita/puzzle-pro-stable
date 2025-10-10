-- =============================
-- PUZZLE MÁGICO — SCHEMA BASE
-- =============================

-- 0) Extensões
create extension if not exists pgcrypto;

-- 1) Enums
do $$ begin
  create type role_type as enum ('comercial','kam','coordenacao','direcao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type mission_type as enum ('daily','weekly','monthly','one_time');
exception when duplicate_object then null; end $$;

do $$ begin
  create type segment_type as enum ('B2C','B2B','Both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type mission_status as enum ('draft','active','inactive','expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type assignment_status as enum ('assigned','in_progress','submitted','approved','rejected','expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type campaign_status as enum ('draft','active','paused','finished');
exception when duplicate_object then null; end $$;

do $$ begin
  create type piece_source as enum ('mission','campaign','commission');
exception when duplicate_object then null; end $$;

-- 2) Helper functions
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- 3) Perfis
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role role_type not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Helper para RLS com fix de tipo
create or replace function public.current_role()
returns role_type
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_role role_type;
begin
  select role into v_role from public.profiles where user_id = auth.uid();
  return v_role;
end;
$$;

-- 4) MISSÕES
create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  type mission_type not null,
  segment segment_type not null default 'B2C',
  reward_eur numeric(10,2) not null default 0,
  start_date date not null,
  end_date date not null,
  status mission_status not null default 'active',
  created_by uuid references public.profiles(user_id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_missions_updated_at on public.missions;
create trigger trg_missions_updated_at
before update on public.missions
for each row execute function public.set_updated_at();

create table if not exists public.mission_assignments (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  status assignment_status not null default 'assigned',
  progress_json jsonb default '{}'::jsonb,
  reward_awarded_eur numeric(10,2) default 0,
  assigned_at timestamptz default now(),
  completed_at timestamptz,
  validated_by uuid references public.profiles(user_id),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (mission_id, user_id)
);

drop trigger if exists trg_mission_assignments_updated_at on public.mission_assignments;
create trigger trg_mission_assignments_updated_at
before update on public.mission_assignments
for each row execute function public.set_updated_at();

create table if not exists public.mission_events (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.mission_assignments(id) on delete cascade,
  event_type text not null,
  payload jsonb not null,
  created_by uuid references public.profiles(user_id),
  created_at timestamptz default now()
);

-- 5) CAMPANHAS
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  segment segment_type not null default 'B2C',
  status campaign_status not null default 'draft',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  distribution text not null default 'proportional',
  created_by uuid references public.profiles(user_id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at
before update on public.campaigns
for each row execute function public.set_updated_at();

create table if not exists public.campaign_tiers (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  threshold integer not null,
  reward_eur numeric(10,2) not null,
  sort_index int not null default 1,
  unique (campaign_id, threshold)
);

create table if not exists public.campaign_participation (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  progress_count integer not null default 0,
  last_update timestamptz default now(),
  unique (campaign_id, user_id)
);

-- 6) PEÇAS DO PUZZLE
create table if not exists public.puzzle_pieces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  source piece_source not null,
  source_id uuid,
  color text,
  shape text,
  label text,
  created_at timestamptz default now()
);

-- 7) PRODUÇÃO DIÁRIA
create table if not exists public.daily_production (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  day date not null,
  b2c_contracts integer not null default 0,
  b2c_at integer not null default 0,
  b2c_solar_contracts integer not null default 0,
  b2c_solar_modules integer not null default 0,
  b2b_meetings integer not null default 0,
  b2b_proposals integer not null default 0,
  b2b_deals integer not null default 0,
  people_served integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, day)
);

drop trigger if exists trg_daily_production_updated_at on public.daily_production;
create trigger trg_daily_production_updated_at
before update on public.daily_production
for each row execute function public.set_updated_at();

-- 8) COMISSÕES — MODELO ATUAL
create table if not exists public.commission_tiers_current (
  id uuid primary key default gen_random_uuid(),
  role role_type not null check (role in ('comercial','kam')),
  tier_order int not null,
  cap_inclusive int not null,
  rate_eur numeric(10,2) not null,
  gate_start int,
  unique (role, tier_order)
);

insert into public.commission_tiers_current(role, tier_order, cap_inclusive, rate_eur, gate_start)
values
  ('comercial', 1, 64, 1.00, 55),
  ('comercial', 2, 84, 5.00, null),
  ('comercial', 3, 104, 7.50, null),
  ('comercial', 4, 154, 10.00, null),
  ('comercial', 5, 999999, 15.00, null),
  ('kam', 1, 64, 1.00, 50),
  ('kam', 2, 84, 5.00, null),
  ('kam', 3, 104, 7.50, null),
  ('kam', 4, 154, 10.00, null),
  ('kam', 5, 999999, 15.00, null)
on conflict do nothing;

-- 9) COMISSÕES — MODELO PARTILHA
create table if not exists public.share_model_settings (
  id boolean primary key default true,
  start_threshold int not null default 63,
  cap1_max int not null default 103,
  rate1_eur numeric(10,2) not null default 40.00,
  rate2_eur numeric(10,2) not null default 50.00,
  base_percent numeric(5,4) not null default 0.25,
  max_percent  numeric(5,4) not null default 0.35,
  updated_at timestamptz default now()
);

insert into public.share_model_settings(id) values (true) on conflict do nothing;

create table if not exists public.share_percent_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  year int not null,
  month int not null,
  percent numeric(5,4) not null check (percent between 0 and 1),
  unique (user_id, year, month)
);

-- 10) FUNÇÕES DE CÁLCULO
create or replace function public.user_monthly_b2c_contracts(p_user uuid, p_year int, p_month int)
returns int language sql stable as $$
  select coalesce(sum(b2c_contracts),0)::int
  from public.daily_production
  where user_id = p_user
    and extract(year from day) = p_year
    and extract(month from day) = p_month;
$$;

create or replace function public.calc_current_commission(p_user uuid, p_year int, p_month int)
returns numeric language plpgsql stable as $$
declare
  v_role role_type;
  v_n int;
  v_total numeric := 0;
  v_prev_cap int := 0;
  r record;
begin
  select role into v_role from public.profiles where user_id = p_user;
  if v_role is null then return 0; end if;
  v_n := public.user_monthly_b2c_contracts(p_user, p_year, p_month);
  for r in select * from public.commission_tiers_current where role = v_role order by tier_order loop
    if r.tier_order = 1 then
      if v_n >= coalesce(r.gate_start, 999999) then
        v_total := v_total + (least(v_n, r.cap_inclusive) * r.rate_eur);
      end if;
    else
      if v_n > v_prev_cap then
        v_total := v_total + greatest(least(v_n, r.cap_inclusive) - v_prev_cap, 0) * r.rate_eur;
      end if;
    end if;
    v_prev_cap := r.cap_inclusive;
  end loop;
  return coalesce(v_total,0);
end;
$$;

create or replace function public.calc_share_margin(p_user uuid, p_year int, p_month int)
returns numeric language plpgsql stable as $$
declare
  v_n int := public.user_monthly_b2c_contracts(p_user, p_year, p_month);
  s record;
begin
  select * into s from public.share_model_settings where id = true;
  if v_n <= s.start_threshold then return 0;
  elsif v_n <= s.cap1_max then return (v_n - s.start_threshold) * s.rate1_eur;
  else return ((s.cap1_max - s.start_threshold) * s.rate1_eur) + (v_n - s.cap1_max) * s.rate2_eur;
  end if;
end;
$$;

create or replace function public.effective_share_percent(p_user uuid, p_year int, p_month int)
returns numeric language sql stable as $$
  with base as (select base_percent from public.share_model_settings where id = true)
  select coalesce(o.percent, b.base_percent)
  from base b
  left join public.share_percent_overrides o on o.user_id = p_user and o.year = p_year and o.month = p_month;
$$;

create or replace function public.calc_share_payout(p_user uuid, p_year int, p_month int)
returns numeric language sql stable as $$
  select public.calc_share_margin(p_user, p_year, p_month) * coalesce(public.effective_share_percent(p_user, p_year, p_month), 0);
$$;

-- 11) VISTAS
create or replace view public.v_user_monthly_commissions as
select
  dp.user_id,
  extract(year from dp.day)::int as year,
  extract(month from dp.day)::int as month,
  public.user_monthly_b2c_contracts(dp.user_id, extract(year from dp.day)::int, extract(month from dp.day)::int) as contracts_b2c,
  public.calc_current_commission(dp.user_id, extract(year from dp.day)::int, extract(month from dp.day)::int) as commission_current_eur,
  public.calc_share_margin(dp.user_id, extract(year from dp.day)::int, extract(month from dp.day)::int) as share_margin_eur,
  public.effective_share_percent(dp.user_id, extract(year from dp.day)::int, extract(month from dp.day)::int) as share_percent,
  public.calc_share_payout(dp.user_id, extract(year from dp.day)::int, extract(month from dp.day)::int) as share_payout_eur
from public.daily_production dp
group by dp.user_id, extract(year from dp.day), extract(month from dp.day);

-- 12) NOTIFICAÇÕES E AUDITORIA
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(user_id) on delete cascade,
  scope text not null,
  channel text not null,
  title text,
  message text not null,
  meta jsonb,
  created_at timestamptz default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  entity text not null,
  entity_id uuid,
  action text not null,
  payload jsonb,
  actor uuid references public.profiles(user_id),
  created_at timestamptz default now()
);

-- =============================
-- RLS
-- =============================
alter table public.profiles enable row level security;
alter table public.missions enable row level security;
alter table public.mission_assignments enable row level security;
alter table public.mission_events enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_tiers enable row level security;
alter table public.campaign_participation enable row level security;
alter table public.puzzle_pieces enable row level security;
alter table public.daily_production enable row level security;
alter table public.commission_tiers_current enable row level security;
alter table public.share_model_settings enable row level security;
alter table public.share_percent_overrides enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles self or mgmt" on public.profiles for select using (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "missions read all active" on public.missions for select using (status in ('active','expired') or public.current_role() in ('coordenacao','direcao'));
create policy "missions manage by direcao" on public.missions for all using (public.current_role() = 'direcao') with check (public.current_role() = 'direcao');
create policy "assignments self" on public.mission_assignments for select using (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "assignments insert mgmt" on public.mission_assignments for insert with check (public.current_role() in ('coordenacao','direcao'));
create policy "assignments update self progress" on public.mission_assignments for update using (user_id = auth.uid()) with check (true);
create policy "assignments update mgmt" on public.mission_assignments for update using (public.current_role() in ('coordenacao','direcao')) with check (true);
create policy "mission_events read" on public.mission_events for select using (exists (select 1 from public.mission_assignments ma where ma.id = mission_events.assignment_id and (ma.user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'))));
create policy "mission_events insert mgmt" on public.mission_events for insert with check (public.current_role() in ('coordenacao','direcao'));
create policy "campaigns read" on public.campaigns for select using (status in ('active','finished') or public.current_role() in ('coordenacao','direcao'));
create policy "campaigns manage by direcao" on public.campaigns for all using (public.current_role() = 'direcao') with check (public.current_role() = 'direcao');
create policy "campaign_participation read self or mgmt" on public.campaign_participation for select using (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "campaign_participation upsert self" on public.campaign_participation for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "puzzle self or mgmt" on public.puzzle_pieces for select using (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "puzzle insert self" on public.puzzle_pieces for insert with check (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "prod read self or mgmt" on public.daily_production for select using (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "prod upsert self" on public.daily_production for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tiers read by mgmt" on public.commission_tiers_current for select using (public.current_role() in ('direcao','coordenacao'));
create policy "tiers manage by direcao" on public.commission_tiers_current for all using (public.current_role() = 'direcao') with check (public.current_role() = 'direcao');
create policy "share settings read mgmt" on public.share_model_settings for select using (public.current_role() in ('direcao','coordenacao'));
create policy "share settings manage direcao" on public.share_model_settings for all using (public.current_role() = 'direcao') with check (public.current_role() = 'direcao');
create policy "share overrides self or mgmt" on public.share_percent_overrides for select using (user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "share overrides upsert mgmt" on public.share_percent_overrides for all using (public.current_role() in ('coordenacao','direcao')) with check (public.current_role() in ('coordenacao','direcao'));
create policy "notifications self or mgmt" on public.notifications for select using (user_id is null or user_id = auth.uid() or public.current_role() in ('coordenacao','direcao'));
create policy "notifications insert mgmt" on public.notifications for insert with check (public.current_role() in ('coordenacao','direcao'));
create policy "audit read mgmt" on public.audit_logs for select using (public.current_role() in ('coordenacao','direcao'));
create policy "audit insert mgmt" on public.audit_logs for insert with check (public.current_role() in ('coordenacao','direcao'));