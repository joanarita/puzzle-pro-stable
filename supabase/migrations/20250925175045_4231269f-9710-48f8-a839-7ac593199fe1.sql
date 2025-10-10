-- Remove the existing restrictive insert policy that causes the violation
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.profiles;

-- Create new policy allowing 'direcao' to create users for 'comercial' and 'kam' roles only
CREATE POLICY "Direcao pode criar utilizadores" 
ON public.profiles
FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM public.profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.role = 'direcao'
  )
  AND role IN ('comercial', 'kam', 'coordenacao')
);

-- Allow users to insert their own profile during signup (for the auth trigger)
CREATE POLICY "Users can insert own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Create policy to allow 'direcao' to view all profiles (needed for the user management interface)
CREATE POLICY "Direcao can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.role = 'direcao'
  )
  OR auth.uid() = user_id
);

-- Create policy to allow 'direcao' to update all profiles
CREATE POLICY "Direcao can update all profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.role = 'direcao'
  )
  OR auth.uid() = user_id
);