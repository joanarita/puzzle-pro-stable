-- Reset password for the financeiro user - they need to create a new password
UPDATE auth.users 
SET encrypted_password = '', email_confirmed_at = now()
WHERE email = 'financeiro@puzzle-energy.com';