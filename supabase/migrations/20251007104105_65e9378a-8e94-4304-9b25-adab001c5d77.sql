-- ============================================================================
-- SECURITY FIX: Remove overly permissive profiles_full_access policy
-- ============================================================================
-- Issue: The profiles_full_access policy allows ANY authenticated user to 
-- read/modify ALL employee data (emails, names, telegram info, roles).
-- This enables phishing attacks, identity theft, and social engineering.
--
-- Solution: Drop the overly permissive policy and create restrictive policies:
-- 1. Users can view and update ONLY their own profile (except role)
-- 2. Management (coordenacao/direcao) can view all profiles
-- 3. Only Direction can update all profiles (for user management)
-- ============================================================================

-- Drop the dangerous policy
DROP POLICY IF EXISTS "profiles_full_access" ON public.profiles;

-- Policy: Users can view their own profile
CREATE POLICY "users_view_own_profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Policy: Users can update their own profile (excluding role field)
CREATE POLICY "users_update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid() 
  AND role = (SELECT role FROM public.profiles WHERE user_id = auth.uid())
);

-- Policy: Coordination can view all profiles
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

-- Policy: Direction can view all profiles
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

-- Policy: Direction can update all profiles (for user management)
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

-- Policy: Direction can insert new profiles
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

-- Note: The existing 'profiles self or mgmt' policy provides similar SELECT access
-- but we're keeping these new policies for clarity and explicit security boundaries.
-- You may want to drop 'profiles self or mgmt' after verifying the new policies work.