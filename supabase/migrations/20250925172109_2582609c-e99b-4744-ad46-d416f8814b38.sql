-- Remover todas as políticas RLS existentes para começar do zero
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Direction can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Direction can manage all profiles" ON public.profiles;

-- Remover função que pode estar causando problemas
DROP FUNCTION IF EXISTS public.get_current_user_role();

-- Criar políticas simples e sem recursão
-- Política 1: Utilizadores podem ver o seu próprio perfil
CREATE POLICY "Enable read access for own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

-- Política 2: Utilizadores podem atualizar o seu próprio perfil
CREATE POLICY "Enable update for own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

-- Política 3: Permitir inserção de perfis (para signup)
CREATE POLICY "Enable insert for authenticated users"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Verificar se as políticas foram aplicadas corretamente
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'profiles';