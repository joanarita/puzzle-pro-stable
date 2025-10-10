-- ============================================================================
-- FASE 2: Atualizar RLS em profiles (Eliminar Recursão)
-- ============================================================================
-- Substitui políticas RLS recursivas por políticas usando has_role()
-- profiles.role continua funcional para compatibilidade
-- Performance e segurança melhoradas
-- ============================================================================

-- 2.1: Dropar políticas recursivas antigas
DROP POLICY IF EXISTS "coordination_view_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "direction_view_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "direction_update_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "direction_insert_profiles" ON public.profiles;

-- 2.2: Recriar política de coordenação (SEM recursão)
CREATE POLICY "coordination_view_all_profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'coordenacao') 
  OR public.has_role(auth.uid(), 'direcao')
);

-- 2.3: Recriar política de atualização da direção (SEM recursão)
CREATE POLICY "direction_update_all_profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'direcao'))
WITH CHECK (public.has_role(auth.uid(), 'direcao'));

-- 2.4: Recriar política de inserção da direção (SEM recursão)
CREATE POLICY "direction_insert_profiles"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'direcao'));

-- 2.5: Comentário explicativo
COMMENT ON TABLE public.profiles IS 
'Employee profiles table with NON-RECURSIVE RLS policies using has_role() SECURITY DEFINER function. profiles.role kept for legacy compatibility.';