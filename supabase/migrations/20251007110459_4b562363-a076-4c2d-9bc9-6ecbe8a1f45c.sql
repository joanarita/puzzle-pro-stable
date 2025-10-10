-- ============================================================================
-- FASE 3: Atualizar Trigger de Signup (Duplo Registro)
-- ============================================================================
-- Modifica handle_auth_user_confirmed para popular roles em:
-- 1. profiles.role (compatibilidade com código existente)
-- 2. user_roles (segurança aprimorada)
-- ============================================================================

-- 3.1: Atualizar função handle_auth_user_confirmed
CREATE OR REPLACE FUNCTION public.handle_auth_user_confirmed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _role_value TEXT;
BEGIN
  -- Buscar perfil pendente (pré-aprovado)
  UPDATE public.profiles
  SET user_id = NEW.id, estado = 'ativo'
  WHERE LOWER(email) = LOWER(NEW.email) AND estado = 'pendente'
  RETURNING role INTO _role_value;
  
  -- Se não encontrou perfil pendente, criar novo com role do metadata
  IF NOT FOUND THEN
    _role_value := COALESCE(NEW.raw_user_meta_data ->> 'role', 'comercial');
    
    INSERT INTO public.profiles (user_id, email, role, estado)
    VALUES (NEW.id, NEW.email, _role_value, 'ativo');
  END IF;
  
  -- CRÍTICO: Inserir em user_roles (nova tabela de segurança)
  -- Garante que role está em ambas as tabelas para compatibilidade total
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, _role_value::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- 3.2: Comentário explicativo
COMMENT ON FUNCTION public.handle_auth_user_confirmed IS 
'Signup trigger: Populates profiles.role (legacy compatibility) AND user_roles (security best practice) on user confirmation. Supports both pre-approved and new signups.';