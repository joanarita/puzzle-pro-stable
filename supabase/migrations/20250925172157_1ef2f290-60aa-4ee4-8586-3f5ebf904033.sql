-- Remover políticas que podem causar recursão
DROP POLICY IF EXISTS "Direction users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Direction users can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Direction users can delete profiles" ON public.profiles;

-- Manter apenas as políticas básicas e seguras
-- Verificar políticas atuais
SELECT policyname, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'profiles';