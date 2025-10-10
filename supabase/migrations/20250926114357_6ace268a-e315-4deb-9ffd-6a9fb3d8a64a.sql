-- Create a better trigger to handle new user signup
-- This will automatically update the profile when a user confirms their email
CREATE OR REPLACE FUNCTION public.handle_auth_user_confirmed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if there's a pending profile for this email
  UPDATE public.profiles
  SET user_id = NEW.id, estado = 'ativo'
  WHERE LOWER(email) = LOWER(NEW.email) AND estado = 'pendente';
  
  -- If no pending profile was found, create a new one
  IF NOT FOUND THEN
    INSERT INTO public.profiles (user_id, email, role, estado)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data ->> 'role', 'comercial'), 'ativo');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop the old trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create new trigger that fires when user is confirmed (not just created)
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW 
  WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.handle_auth_user_confirmed();