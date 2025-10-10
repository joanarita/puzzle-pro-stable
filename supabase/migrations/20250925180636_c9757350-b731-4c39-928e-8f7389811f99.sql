-- Emergency fix: Temporarily disable RLS completely
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Drop all existing policies to clean slate
DROP POLICY IF EXISTS "Direcao full access" ON public.profiles;
DROP POLICY IF EXISTS "Users can access own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_full_access" ON public.profiles;

-- Re-enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create completely open policy for all authenticated users
CREATE POLICY "profiles_full_access"
ON public.profiles
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);