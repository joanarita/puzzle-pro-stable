-- Fix security linter warnings

-- 1) Add RLS policies to campaign_tiers
create policy "campaign_tiers read with campaign" on public.campaign_tiers
for select using (
  exists (
    select 1 from public.campaigns c
    where c.id = campaign_tiers.campaign_id
      and (c.status in ('active','finished') or public.current_role() in ('coordenacao','direcao'))
  )
);

create policy "campaign_tiers manage by direcao" on public.campaign_tiers
for all using (public.current_role() = 'direcao') with check (public.current_role() = 'direcao');

-- 2) Drop and recreate view without SECURITY DEFINER
drop view if exists public.v_user_monthly_commissions;
create view public.v_user_monthly_commissions as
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

-- 3) Add search_path to all calculation functions
create or replace function public.user_monthly_b2c_contracts(p_user uuid, p_year int, p_month int)
returns int 
language sql 
stable 
set search_path = public
as $$
  select coalesce(sum(b2c_contracts),0)::int
  from public.daily_production
  where user_id = p_user
    and extract(year from day) = p_year
    and extract(month from day) = p_month;
$$;

create or replace function public.calc_current_commission(p_user uuid, p_year int, p_month int)
returns numeric 
language plpgsql 
stable 
set search_path = public
as $$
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
returns numeric 
language plpgsql 
stable 
set search_path = public
as $$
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
returns numeric 
language sql 
stable 
set search_path = public
as $$
  with base as (select base_percent from public.share_model_settings where id = true)
  select coalesce(o.percent, b.base_percent)
  from base b
  left join public.share_percent_overrides o on o.user_id = p_user and o.year = p_year and o.month = p_month;
$$;

create or replace function public.calc_share_payout(p_user uuid, p_year int, p_month int)
returns numeric 
language sql 
stable 
set search_path = public
as $$
  select public.calc_share_margin(p_user, p_year, p_month) * coalesce(public.effective_share_percent(p_user, p_year, p_month), 0);
$$;