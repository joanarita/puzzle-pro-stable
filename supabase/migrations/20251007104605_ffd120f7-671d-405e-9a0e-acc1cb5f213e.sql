-- ============================================================================
-- SECURITY FIX: Fix overly permissive profiles RLS policies
-- ============================================================================
-- Issue: The profiles_full_access policy allows ANY authenticated user to 
-- read/modify ALL employee data (emails, names, telegram info, roles).
--
-- Solution: Drop ALL existing policies and recreate with proper restrictions
-- ============================================================================

-- Drop ALL existing policies on profiles table to ensure clean state
DROP POLICY IF EXISTS "profiles_full_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles self or mgmt" ON public.profiles;
DROP POLICY IF EXISTS "users_view_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "users_update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "coordination_view_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "direction_view_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "direction_update_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "direction_insert_profiles" ON public.profiles;

-- Policy 1: Users can view their own profile
CREATE POLICY "users_view_own_profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Policy 2: Users can update their own profile (but cannot change their role)
CREATE POLICY "users_update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid() 
  AND role = (SELECT role FROM public.profiles WHERE user_id = auth.uid())
);

-- Policy 3: Coordination can view all profiles
CREATE POLICY "coordination_view_all_profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role = 'coordenacao'
    AND estado = 'ativo'
  )
);

-- Policy 4: Direction can view all profiles
CREATE POLICY "direction_view_all_profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role = 'direcao'
    AND estado = 'ativo'
  )
);

-- Policy 5: Direction can update all profiles (for user management)
CREATE POLICY "direction_update_all_profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role = 'direcao'
    AND estado = 'ativo'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role = 'direcao'
    AND estado = 'ativo'
  )
);

-- Policy 6: Direction can insert new profiles
CREATE POLICY "direction_insert_profiles"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() 
    AND role = 'direcao'
    AND estado = 'ativo'
  )
);

-- Add comment explaining the security fix
COMMENT ON TABLE public.profiles IS 
'Employee profiles table with restricted RLS policies: users can only see/edit their own profile, management can view all profiles, only Direction can modify all profiles.';