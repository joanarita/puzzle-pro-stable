-- Fix security issues - set proper search_path for functions
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (SELECT role FROM public.profiles WHERE user_id = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Fix the log_user_access function search path
CREATE OR REPLACE FUNCTION public.log_user_access(user_ip text DEFAULT NULL::text, user_device text DEFAULT NULL::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update last login
  UPDATE public.profiles 
  SET ultimo_login = now()
  WHERE user_id = auth.uid();
  
  -- Insert access log
  INSERT INTO public.access_logs (user_id, ip, dispositivo)
  VALUES (
    (SELECT id FROM public.profiles WHERE user_id = auth.uid()),
    user_ip,
    user_device
  );
END;
$$;

-- Fix the handle_new_user function search path
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, role)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data ->> 'role', 'comercial'));
  RETURN NEW;
END;
$$;