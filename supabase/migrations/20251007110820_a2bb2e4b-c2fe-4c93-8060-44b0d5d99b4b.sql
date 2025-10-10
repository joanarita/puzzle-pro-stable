-- ============================================================================
-- FASE 4: Limpeza (Remover Funções Órfãs) - CORRIGIDO
-- ============================================================================
-- Remove funções não utilizadas do banco de dados
-- Mantém apenas handle_auth_user_confirmed como trigger ativo
-- Não toca em objetos do schema auth (gerenciado pelo Supabase)
-- ============================================================================

-- 4.1: Remover função handle_new_user (nunca foi associada a trigger)
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- 4.2: Remover função handle_new_auth_user (nunca foi associada a trigger)
DROP FUNCTION IF EXISTS public.handle_new_auth_user() CASCADE;

-- 4.3: Comentário explicativo sobre a arquitetura final
COMMENT ON SCHEMA public IS 
'Schema público com arquitetura de roles segura: user_roles (tabela dedicada) + has_role() (SECURITY DEFINER) + profiles.role (compatibilidade). Funções órfãs removidas.';