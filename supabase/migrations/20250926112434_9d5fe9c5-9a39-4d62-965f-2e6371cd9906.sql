-- Drop the existing constraint
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_estado_check;

-- Add the corrected constraint with 'pendente' included
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_estado_check 
CHECK (estado IN ('pendente', 'ativo', 'inativo'));