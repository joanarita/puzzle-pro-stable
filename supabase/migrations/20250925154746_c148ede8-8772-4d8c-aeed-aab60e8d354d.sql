-- Update profiles table with additional columns for access management
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS nome TEXT,
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'ativo' CHECK (estado IN ('ativo', 'inativo')),
ADD COLUMN IF NOT EXISTS ultimo_login TIMESTAMP WITH TIME ZONE;

-- Create access logs table
CREATE TABLE IF NOT EXISTS public.access_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  data_hora TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ip TEXT,
  dispositivo TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on access_logs
ALTER TABLE public.access_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles (Direction can manage all users)
DROP POLICY IF EXISTS "Direction can manage all profiles" ON public.profiles;
CREATE POLICY "Direction can manage all profiles" ON public.profiles
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'direcao'
  )
);

-- RLS Policies for access_logs (Direction can view all logs)
CREATE POLICY "Direction can view all access logs" ON public.access_logs
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'direcao'
  )
);

CREATE POLICY "Direction can manage access logs" ON public.access_logs
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'direcao'
  )
);

-- Function to log user access
CREATE OR REPLACE FUNCTION public.log_user_access(user_ip TEXT DEFAULT NULL, user_device TEXT DEFAULT NULL)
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

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_access_logs_user_id ON public.access_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_access_logs_data_hora ON public.access_logs(data_hora DESC);