-- Manually fix the financeiro@puzzle-energy.com profile
UPDATE public.profiles 
SET user_id = (
  SELECT id FROM auth.users 
  WHERE email = 'financeiro@puzzle-energy.com' 
  LIMIT 1
), 
estado = 'ativo' 
WHERE email = 'financeiro@puzzle-energy.com' AND estado = 'pendente';