-- Create a security definer function to activate user profile after signup
CREATE OR REPLACE FUNCTION public.activate_user_profile(user_email text, auth_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update the profile with real user_id and activate it
  UPDATE public.profiles
  SET user_id = auth_user_id, estado = 'ativo'
  WHERE LOWER(email) = LOWER(user_email) AND estado = 'pendente';
  
  -- Return true if a row was updated
  RETURN FOUND;
END;
$$;