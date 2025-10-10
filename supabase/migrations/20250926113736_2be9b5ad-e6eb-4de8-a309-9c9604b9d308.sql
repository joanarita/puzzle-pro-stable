-- Create a security definer function to check if email is pre-approved
-- This bypasses RLS since it runs with elevated privileges
CREATE OR REPLACE FUNCTION public.check_email_pre_approved(email_to_check text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile_record profiles%ROWTYPE;
BEGIN
  -- Find the profile with matching email (case-insensitive)
  SELECT * INTO profile_record
  FROM public.profiles
  WHERE LOWER(email) = LOWER(email_to_check)
  AND estado = 'pendente';
  
  -- Return the profile data if found, null if not
  IF FOUND THEN
    RETURN jsonb_build_object(
      'id', profile_record.id,
      'email', profile_record.email,
      'role', profile_record.role,
      'estado', profile_record.estado,
      'nome', profile_record.nome
    );
  ELSE
    RETURN NULL;
  END IF;
END;
$$;