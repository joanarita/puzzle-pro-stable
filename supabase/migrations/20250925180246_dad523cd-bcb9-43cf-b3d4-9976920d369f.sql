-- Emergency fix: Remove all existing restrictive policies that might block direcao users
DROP POLICY IF EXISTS "Direcao pode criar utilizadores" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Direcao can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Direcao can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for own profile" ON public.profiles;

-- Create the full access policy for direcao users
CREATE POLICY "Direcao full access"
ON public.profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
    AND p.role = 'direcao'
  )
)
WITH CHECK (true);

-- Allow users to access their own profile (needed for other roles and general functionality)
CREATE POLICY "Users can access own profile"
ON public.profiles
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);