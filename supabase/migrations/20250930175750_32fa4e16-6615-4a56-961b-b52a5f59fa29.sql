-- Enable pg_net extension for HTTP requests from triggers
create extension if not exists pg_net with schema extensions;

-- Function to call edge function via HTTP
create or replace function public.trigger_edge_function(
  function_name text,
  payload jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  request_id bigint;
begin
  select extensions.http_post(
    url := 'https://zxkfqzepjfsyuyhcouyy.supabase.co/functions/v1/' || function_name,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := payload
  ) into request_id;
end;
$$;

-- Trigger function for mission completion
create or replace function public.notify_mission_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only trigger when status changes to 'approved'
  if NEW.status = 'approved' and (OLD is null or OLD.status != 'approved') then
    perform public.trigger_edge_function(
      'on_mission_completed',
      jsonb_build_object(
        'type', TG_OP,
        'table', TG_TABLE_NAME,
        'record', row_to_json(NEW),
        'old_record', row_to_json(OLD)
      )
    );
  end if;
  return NEW;
end;
$$;

-- Trigger function for campaign progress
create or replace function public.notify_campaign_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Trigger on any progress count update
  if NEW.progress_count != COALESCE(OLD.progress_count, 0) then
    perform public.trigger_edge_function(
      'on_campaign_progress',
      jsonb_build_object(
        'type', TG_OP,
        'table', TG_TABLE_NAME,
        'record', row_to_json(NEW),
        'old_record', row_to_json(OLD)
      )
    );
  end if;
  return NEW;
end;
$$;

-- Trigger function for commission tier changes
create or replace function public.notify_commission_tier_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Trigger on insert or when b2c_contracts changes
  if TG_OP = 'INSERT' or (NEW.b2c_contracts != COALESCE(OLD.b2c_contracts, 0)) then
    perform public.trigger_edge_function(
      'on_commission_tier_change',
      jsonb_build_object(
        'type', TG_OP,
        'table', TG_TABLE_NAME,
        'record', row_to_json(NEW),
        'old_record', row_to_json(OLD)
      )
    );
  end if;
  return NEW;
end;
$$;

-- Create triggers
drop trigger if exists trg_mission_completed on public.mission_assignments;
create trigger trg_mission_completed
  after insert or update on public.mission_assignments
  for each row
  execute function public.notify_mission_completed();

drop trigger if exists trg_campaign_progress on public.campaign_participation;
create trigger trg_campaign_progress
  after insert or update on public.campaign_participation
  for each row
  execute function public.notify_campaign_progress();

drop trigger if exists trg_commission_tier_change on public.daily_production;
create trigger trg_commission_tier_change
  after insert or update on public.daily_production
  for each row
  execute function public.notify_commission_tier_change();