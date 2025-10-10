-- Confirmar o email e ativar o perfil automaticamente
UPDATE auth.users 
SET email_confirmed_at = now()
WHERE email = 'financeiro@puzzle-energy.com';

-- Ativar o perfil e associar o user_id
UPDATE profiles 
SET user_id = (SELECT id FROM auth.users WHERE email = 'financeiro@puzzle-energy.com'),
    estado = 'ativo'
WHERE email = 'financeiro@puzzle-energy.com';