-- ============================================
-- SECURITY FIX: Protect Employee Personal Data
-- ============================================
-- Issue: profiles table is publicly readable, exposing employee emails, 
-- names, roles, and Telegram usernames to unauthorized access
-- 
-- Solution: Remove overly permissive policies and implement proper RLS

-- Step 1: Drop any overly permissive policies that allow public access
DROP POLICY IF EXISTS "profiles_full_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles self or mgmt" ON public.profiles;
DROP POLICY IF EXISTS "public_profiles_read" ON public.profiles;
DROP POLICY IF EXISTS "allow_public_read_profiles" ON public.profiles;

-- Step 2: Ensure proper RLS policies are in place
-- These should already exist, but we'll recreate them to be certain

-- Policy 1: Users can view their own profile
DROP POLICY IF EXISTS "users_view_own_profile" ON public.profiles;
CREATE POLICY "users_view_own_profile" 
ON public.profiles 
FOR SELECT 
USING (user_id = auth.uid());

-- Policy 2: Users can update their own profile (but not change role)
DROP POLICY IF EXISTS "users_update_own_profile" ON public.profiles;
CREATE POLICY "users_update_own_profile" 
ON public.profiles 
FOR UPDATE 
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid() 
  AND role = (SELECT role FROM public.profiles WHERE user_id = auth.uid())
);

-- Policy 3: Coordination can view all profiles (for team management)
DROP POLICY IF EXISTS "coordination_view_all_profiles" ON public.profiles;
CREATE POLICY "coordination_view_all_profiles" 
ON public.profiles 
FOR SELECT 
USING (
  has_role(auth.uid(), 'coordenacao'::app_role) 
  OR has_role(auth.uid(), 'direcao'::app_role)
);

-- Policy 4: Direction can update all profiles
DROP POLICY IF EXISTS "direction_update_all_profiles" ON public.profiles;
CREATE POLICY "direction_update_all_profiles" 
ON public.profiles 
FOR UPDATE 
USING (has_role(auth.uid(), 'direcao'::app_role))
WITH CHECK (has_role(auth.uid(), 'direcao'::app_role));

-- Policy 5: Direction can insert new profiles (for user creation)
DROP POLICY IF EXISTS "direction_insert_profiles" ON public.profiles;
CREATE POLICY "direction_insert_profiles" 
ON public.profiles 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'direcao'::app_role));

-- Step 3: Verify RLS is enabled on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Step 4: Add comment documenting the security fix
COMMENT ON TABLE public.profiles IS 'Employee profiles table with RLS protection. Access restricted to: own profile (all users), all profiles (coordenacao/direcao only). Fixed: 2025-10-07 - Removed public access policies.';

-- Step 5: Ensure no DELETE policy exists (profiles should only be soft-deleted by direction)
DROP POLICY IF EXISTS "direction_delete_profiles" ON public.profiles;
-- We do NOT create a DELETE policy - profiles should be soft-deleted by setting estado='inativo'