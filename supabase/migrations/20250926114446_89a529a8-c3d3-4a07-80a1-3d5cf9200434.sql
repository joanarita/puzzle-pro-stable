-- Remove the problematic activate_user_profile function since we now use triggers
DROP FUNCTION IF EXISTS public.activate_user_profile(text, uuid);