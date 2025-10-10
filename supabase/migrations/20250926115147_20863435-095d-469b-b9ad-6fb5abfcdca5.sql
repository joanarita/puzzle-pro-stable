-- Delete the problematic auth user so they can sign up fresh
DELETE FROM auth.users WHERE email = 'financeiro@puzzle-energy.com';

-- Update the profile to be pending again so they can register normally
UPDATE profiles 
SET user_id = NULL, estado = 'pendente' 
WHERE email = 'financeiro@puzzle-energy.com';