-- Add 'estado' column to profiles table for managing user status
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS estado text DEFAULT 'ativo' CHECK (estado IN ('ativo', 'inativo', 'pendente'));

-- Update existing profiles to have 'ativo' status
UPDATE public.profiles SET estado = 'ativo' WHERE estado IS NULL;

-- Add comments for clarity
COMMENT ON COLUMN public.profiles.estado IS 'Status do utilizador: ativo (pode aceder), inativo (bloqueado), pendente (pré-aprovado mas ainda não registado)';

-- Update the profiles table to allow nullable user_id for pre-approved emails
ALTER TABLE public.profiles ALTER COLUMN user_id DROP NOT NULL;

-- Add unique constraint on email to prevent duplicates
ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_unique UNIQUE (email);

-- Create index for better performance on email lookups
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id) WHERE user_id IS NOT NULL;