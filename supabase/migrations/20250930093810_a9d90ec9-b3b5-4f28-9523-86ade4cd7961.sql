-- Add digest_prefs column to b2b_alert_overrides
ALTER TABLE public.b2b_alert_overrides 
ADD COLUMN IF NOT EXISTS digest_prefs jsonb DEFAULT '{
  "daily_enabled": false,
  "daily_time": "09:00",
  "weekly_enabled": false,
  "weekly_day": 1,
  "weekly_time": "09:00"
}'::jsonb;