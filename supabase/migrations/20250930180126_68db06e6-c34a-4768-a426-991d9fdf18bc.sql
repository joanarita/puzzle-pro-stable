-- Drop old triggers and functions
drop trigger if exists trg_mission_completed on public.mission_assignments;
drop trigger if exists trg_campaign_progress on public.campaign_participation;
drop trigger if exists trg_commission_tier_change on public.daily_production;
drop function if exists public.notify_mission_completed();
drop function if exists public.notify_campaign_progress();
drop function if exists public.notify_commission_tier_change();
drop function if exists public.trigger_edge_function(text, jsonb);

-- 1. Trigger wrapper for mission completion
create or replace function notify_on_mission_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and (old is null or old.status is distinct from 'approved') then
    perform
      extensions.http_post(
        url := 'https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/on_mission_completed',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object('record', row_to_json(new), 'old_record', row_to_json(old))
      );
  end if;
  return new;
end;
$$;

-- Trigger for missions
create trigger trg_notify_on_mission_completed
after insert or update on public.mission_assignments
for each row
execute function notify_on_mission_completed();

-- 2. Trigger wrapper for campaign progress
create or replace function notify_on_campaign_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.progress_count > coalesce(old.progress_count, 0) then
    perform
      extensions.http_post(
        url := 'https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/on_campaign_progress',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object('record', row_to_json(new), 'old_record', row_to_json(old))
      );
  end if;
  return new;
end;
$$;

-- Trigger for campaigns
create trigger trg_notify_on_campaign_progress
after insert or update on public.campaign_participation
for each row
execute function notify_on_campaign_progress();

-- 3. Trigger wrapper for commission tier changes
create or replace function notify_on_commission_tier_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  contracts_now int;
  contracts_before int;
  v_year int;
  v_month int;
begin
  v_year := extract(year from new.day)::int;
  v_month := extract(month from new.day)::int;
  
  contracts_now := public.user_monthly_b2c_contracts(new.user_id, v_year, v_month);
  
  if old is not null then
    contracts_before := public.user_monthly_b2c_contracts(old.user_id, v_year, v_month);
  else
    contracts_before := 0;
  end if;

  if contracts_now > contracts_before then
    perform
      extensions.http_post(
        url := 'https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/on_commission_tier_change',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object('record', row_to_json(new), 'old_record', row_to_json(old))
      );
  end if;

  return new;
end;
$$;

-- Trigger for commission tier changes
create trigger trg_notify_on_commission_tier_change
after insert or update on public.daily_production
for each row
execute function notify_on_commission_tier_change();