-- ============================================================================
-- FASE 1: Criar Infraestrutura de Roles (SEM tocar no existente)
-- ============================================================================
-- Cria tabela user_roles dedicada para evitar escalação de privilégios
-- Migra roles existentes de profiles para user_roles
-- Cria função SECURITY DEFINER para evitar recursão RLS
-- ============================================================================

-- 1.1: Criar enum de roles
CREATE TYPE public.app_role AS ENUM ('comercial', 'kam', 'coordenacao', 'direcao');

-- 1.2: Criar tabela user_roles
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, role)
);

-- 1.3: Migrar roles existentes de profiles para user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, role::app_role
FROM public.profiles
WHERE user_id IS NOT NULL AND role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- 1.4: Criar função SECURITY DEFINER para evitar recursão RLS
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 1.5: Habilitar RLS em user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 1.6: Políticas RLS para user_roles
CREATE POLICY "users_view_own_roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "direction_manage_roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'direcao'))
WITH CHECK (public.has_role(auth.uid(), 'direcao'));

-- 1.7: Comentários explicativos
COMMENT ON TABLE public.user_roles IS 'Dedicated roles table to prevent privilege escalation. Roles are managed separately from user profiles for enhanced security.';
COMMENT ON FUNCTION public.has_role IS 'SECURITY DEFINER function to check user roles without RLS recursion. Used in RLS policies across the database.';