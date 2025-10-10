-- 1️⃣ Criar schema dedicado para extensões
CREATE SCHEMA IF NOT EXISTS extensions;

-- 2️⃣ Mover extensões para o schema extensions (se existirem)
-- Nota: Algumas extensões podem não existir, então usamos DO block para evitar erros
DO $$
BEGIN
  -- Tentar mover pgcrypto se existir
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto') THEN
    ALTER EXTENSION pgcrypto SET SCHEMA extensions;
  END IF;
  
  -- Tentar mover pg_trgm se existir
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    ALTER EXTENSION pg_trgm SET SCHEMA extensions;
  END IF;
  
  -- Tentar mover uuid-ossp se existir
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'uuid-ossp') THEN
    ALTER EXTENSION "uuid-ossp" SET SCHEMA extensions;
  END IF;
END $$;

-- 3️⃣ Garantir que todas as funções custom usam search_path = public
-- Listar e atualizar funções que não têm search_path definido

-- update_updated_at_column
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;

-- handle_new_user
ALTER FUNCTION public.handle_new_user() SET search_path = public;

-- handle_new_auth_user
ALTER FUNCTION public.handle_new_auth_user() SET search_path = public;

-- log_user_access
ALTER FUNCTION public.log_user_access(text, text) SET search_path = public;

-- is_direcao
ALTER FUNCTION public.is_direcao() SET search_path = public;

-- substituicao_ativar
ALTER FUNCTION public.substituicao_ativar(uuid, uuid, date, date, text) SET search_path = public;

-- substituicao_encerrar
ALTER FUNCTION public.substituicao_encerrar(uuid) SET search_path = public;

-- b2b_atividade_add
ALTER FUNCTION public.b2b_atividade_add(uuid, text, text, uuid) SET search_path = public;

-- b2b_parceiro_reassign
ALTER FUNCTION public.b2b_parceiro_reassign(uuid, uuid, text) SET search_path = public;

-- validate_b2b_transfer_permissions
ALTER FUNCTION public.validate_b2b_transfer_permissions(text, uuid, uuid) SET search_path = public;

-- handle_missao_completed
ALTER FUNCTION public.handle_missao_completed() SET search_path = public;

-- create_mgm_contact_task
ALTER FUNCTION public.create_mgm_contact_task() SET search_path = public;

-- check_email_pre_approved
ALTER FUNCTION public.check_email_pre_approved(text) SET search_path = public;

-- handle_auth_user_confirmed
ALTER FUNCTION public.handle_auth_user_confirmed() SET search_path = public;

-- validate_mgm_contract
ALTER FUNCTION public.validate_mgm_contract() SET search_path = public;

-- validate_origem_totals
ALTER FUNCTION public.validate_origem_totals() SET search_path = public;

-- calculate_contact_nivel
ALTER FUNCTION public.calculate_contact_nivel() SET search_path = public;

-- mark_notification_action
ALTER FUNCTION public.mark_notification_action(uuid, text) SET search_path = public;

-- transfer_mgm_subtree
ALTER FUNCTION public.transfer_mgm_subtree(uuid, uuid) SET search_path = public;

-- b2b_pct_comissao_para
ALTER FUNCTION public.b2b_pct_comissao_para(uuid, date) SET search_path = public;

-- b2b_pct_partilha_parceiro
ALTER FUNCTION public.b2b_pct_partilha_parceiro() SET search_path = public;

-- b2b_pontos_por_contrato
ALTER FUNCTION public.b2b_pontos_por_contrato() SET search_path = public;

-- current_role_app
ALTER FUNCTION public.current_role_app() SET search_path = public;

-- trg_b2b_contratos_fill_params
ALTER FUNCTION public.trg_b2b_contratos_fill_params() SET search_path = public;

-- app_role
ALTER FUNCTION public.app_role() SET search_path = public;

-- b2b_t_por_cma
ALTER FUNCTION public.b2b_t_por_cma(numeric) SET search_path = public;

-- trg_b2b_contratos_fill
ALTER FUNCTION public.trg_b2b_contratos_fill() SET search_path = public;

-- b2b_simulacao
ALTER FUNCTION public.b2b_simulacao(uuid, date, date) SET search_path = public;

-- b2b_contratos_set_defaults
ALTER FUNCTION public.b2b_contratos_set_defaults() SET search_path = public;

-- b2b_simular
ALTER FUNCTION public.b2b_simular(integer, integer, integer) SET search_path = public;

-- b2b_contrato_create
ALTER FUNCTION public.b2b_contrato_create(uuid, text, integer, integer, integer, uuid, boolean, uuid, uuid) SET search_path = public;

-- b2b_t_versao_ativa
ALTER FUNCTION public.b2b_t_versao_ativa() SET search_path = public;

-- b2b_transfer_portfolio
ALTER FUNCTION public.b2b_transfer_portfolio(uuid, uuid, text) SET search_path = public;

-- b2b_transfer_direct_deals
ALTER FUNCTION public.b2b_transfer_direct_deals(uuid, uuid, text) SET search_path = public;

-- create_followup_tasks_for_won_deal
ALTER FUNCTION public.create_followup_tasks_for_won_deal() SET search_path = public;

-- check_partner_exists
ALTER FUNCTION public.check_partner_exists(text, text) SET search_path = public;

-- trg_b2b_parceiros_validate
ALTER FUNCTION public.trg_b2b_parceiros_validate() SET search_path = public;

-- b2b_parceiro_reassign_enhanced
ALTER FUNCTION public.b2b_parceiro_reassign_enhanced(uuid, uuid, text) SET search_path = public;

-- b2b_transfer_portfolio_enhanced
ALTER FUNCTION public.b2b_transfer_portfolio_enhanced(uuid, uuid, text) SET search_path = public;

-- set_b2b_ownership_fields
ALTER FUNCTION public.set_b2b_ownership_fields() SET search_path = public;

-- handle_kam_deactivation
ALTER FUNCTION public.handle_kam_deactivation() SET search_path = public;

-- create_transfer_notification
ALTER FUNCTION public.create_transfer_notification(uuid, uuid, text, integer, integer) SET search_path = public;

-- process_b2b_alerts
ALTER FUNCTION public.process_b2b_alerts() SET search_path = public;

-- calculate_kam_performance
ALTER FUNCTION public.calculate_kam_performance(uuid, text) SET search_path = public;

-- update_performance_on_contract_change
ALTER FUNCTION public.update_performance_on_contract_change() SET search_path = public;

-- create_post_sale_alerts
ALTER FUNCTION public.create_post_sale_alerts() SET search_path = public;

-- process_intelligent_suggestions
ALTER FUNCTION public.process_intelligent_suggestions() SET search_path = public;

-- 4️⃣ Reforçar permissões no schema public
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Comentário de confirmação
COMMENT ON SCHEMA extensions IS 'Schema dedicado para extensões PostgreSQL - migrado de public para melhor organização e segurança';
COMMENT ON SCHEMA public IS 'Schema principal da aplicação com permissões restritas - CREATE revogado de PUBLIC';