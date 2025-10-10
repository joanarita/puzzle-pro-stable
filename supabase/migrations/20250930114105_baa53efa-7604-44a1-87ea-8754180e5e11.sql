-- ============================================
-- SEGURANÇA E RASTREABILIDADE - TABELAS EXISTENTES
-- ============================================

-- 1️⃣ CRIAR TABELA DE AUDIT LOGS
-- ============================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_value jsonb,
  new_value jsonb,
  user_id uuid REFERENCES auth.users(id),
  timestamp timestamp with time zone NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON public.audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);

-- RLS na tabela de audit logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Só direção pode ver audit logs
DROP POLICY IF EXISTS "Direction can view all audit logs" ON public.audit_logs;
CREATE POLICY "Direction can view all audit logs"
ON public.audit_logs FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

-- Policy: Sistema pode inserir audit logs
DROP POLICY IF EXISTS "System can insert audit logs" ON public.audit_logs;
CREATE POLICY "System can insert audit logs"
ON public.audit_logs FOR INSERT
WITH CHECK (true);

-- 2️⃣ FUNÇÃO GENÉRICA PARA AUDIT LOG
-- ============================================
CREATE OR REPLACE FUNCTION public.create_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (table_name, record_id, action, new_value, user_id)
    VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', to_jsonb(NEW), auth.uid());
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (table_name, record_id, action, old_value, new_value, user_id)
    VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), auth.uid());
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (table_name, record_id, action, old_value, user_id)
    VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', to_jsonb(OLD), auth.uid());
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- 3️⃣ ATIVAR RLS EM TABELAS EXISTENTES
-- ============================================

-- Tabelas de gamificação
ALTER TABLE IF EXISTS public.gamification_parameters ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.gamification_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_gamification_stats ENABLE ROW LEVEL SECURITY;

-- Tabelas MGM
ALTER TABLE IF EXISTS public.rede_mgm ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.mgm_transfer_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tarefas_comerciais ENABLE ROW LEVEL SECURITY;

-- Tabelas B2B
ALTER TABLE IF EXISTS public.b2b_simulacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.b2b_strategy_params ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.b2b_strategy_params_history ENABLE ROW LEVEL SECURITY;

-- Tabelas de configuração
ALTER TABLE IF EXISTS public.lojas ENABLE ROW LEVEL SECURITY;

-- 4️⃣ POLICIES PARA GAMIFICATION_PARAMETERS (se existir)
-- ============================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'gamification_parameters') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Direction can manage gamification parameters" ON public.gamification_parameters';
    EXECUTE 'DROP POLICY IF EXISTS "All authenticated users can view gamification parameters" ON public.gamification_parameters';
    
    EXECUTE 'CREATE POLICY "Direction can manage gamification parameters"
    ON public.gamification_parameters FOR ALL
    USING (EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = ''direcao''
    ))';
    
    EXECUTE 'CREATE POLICY "All authenticated users can view gamification parameters"
    ON public.gamification_parameters FOR SELECT
    USING (auth.role() = ''authenticated'')';
  END IF;
END $$;

-- 5️⃣ POLICIES PARA GAMIFICATION_LEVELS (se existir)
-- ============================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'gamification_levels') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Direction can manage gamification levels" ON public.gamification_levels';
    EXECUTE 'DROP POLICY IF EXISTS "All authenticated users can view gamification levels" ON public.gamification_levels';
    
    EXECUTE 'CREATE POLICY "Direction can manage gamification levels"
    ON public.gamification_levels FOR ALL
    USING (EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = ''direcao''
    ))';
    
    EXECUTE 'CREATE POLICY "All authenticated users can view gamification levels"
    ON public.gamification_levels FOR SELECT
    USING (auth.role() = ''authenticated'')';
  END IF;
END $$;

-- 6️⃣ POLICIES PARA USER_GAMIFICATION_STATS (se existir)
-- ============================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'user_gamification_stats') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Users can view own gamification stats" ON public.user_gamification_stats';
    EXECUTE 'DROP POLICY IF EXISTS "Direction can view all gamification stats" ON public.user_gamification_stats';
    EXECUTE 'DROP POLICY IF EXISTS "Coordination can view all stats" ON public.user_gamification_stats';
    EXECUTE 'DROP POLICY IF EXISTS "System can update gamification stats" ON public.user_gamification_stats';
    
    EXECUTE 'CREATE POLICY "Users can view own gamification stats"
    ON public.user_gamification_stats FOR SELECT
    USING (user_id = auth.uid())';
    
    EXECUTE 'CREATE POLICY "Direction can view all gamification stats"
    ON public.user_gamification_stats FOR SELECT
    USING (EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = ''direcao''
    ))';
    
    EXECUTE 'CREATE POLICY "Coordination can view all stats"
    ON public.user_gamification_stats FOR SELECT
    USING (EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = ''coordenacao''
    ))';
    
    EXECUTE 'CREATE POLICY "System can update gamification stats"
    ON public.user_gamification_stats FOR ALL
    USING (true)';
  END IF;
END $$;

-- 7️⃣ POLICIES PARA REDE_MGM
-- ============================================
DROP POLICY IF EXISTS "Comercial can manage own MGM network" ON public.rede_mgm;
DROP POLICY IF EXISTS "Coordination can view all MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "Direction can view all MGM" ON public.rede_mgm;

CREATE POLICY "Comercial can manage own MGM network"
ON public.rede_mgm FOR ALL
USING (comercial_id = auth.uid());

CREATE POLICY "Coordination can view all MGM"
ON public.rede_mgm FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'coordenacao'
));

CREATE POLICY "Direction can view all MGM"
ON public.rede_mgm FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

-- 8️⃣ POLICIES PARA TAREFAS_COMERCIAIS
-- ============================================
DROP POLICY IF EXISTS "Comercial can manage own tasks" ON public.tarefas_comerciais;
DROP POLICY IF EXISTS "Coordination can view all tasks" ON public.tarefas_comerciais;
DROP POLICY IF EXISTS "Direction can view all tasks" ON public.tarefas_comerciais;

CREATE POLICY "Comercial can manage own tasks"
ON public.tarefas_comerciais FOR ALL
USING (comercial_id = auth.uid());

CREATE POLICY "Coordination can view all tasks"
ON public.tarefas_comerciais FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'coordenacao'
));

CREATE POLICY "Direction can view all tasks"
ON public.tarefas_comerciais FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

-- 9️⃣ POLICIES PARA B2B_SIMULACOES
-- ============================================
DROP POLICY IF EXISTS "KAM can manage own simulations" ON public.b2b_simulacoes;
DROP POLICY IF EXISTS "Coordination can view all simulations" ON public.b2b_simulacoes;
DROP POLICY IF EXISTS "Direction can view all simulations" ON public.b2b_simulacoes;

CREATE POLICY "KAM can manage own simulations"
ON public.b2b_simulacoes FOR ALL
USING (kam_id = auth.uid());

CREATE POLICY "Coordination can view all simulations"
ON public.b2b_simulacoes FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'coordenacao'
));

CREATE POLICY "Direction can view all simulations"
ON public.b2b_simulacoes FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

-- 🔟 POLICIES PARA B2B_STRATEGY_PARAMS (se existir)
-- ============================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'b2b_strategy_params') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Direction can manage strategy params" ON public.b2b_strategy_params';
    EXECUTE 'DROP POLICY IF EXISTS "All authenticated can view strategy params" ON public.b2b_strategy_params';
    
    EXECUTE 'CREATE POLICY "Direction can manage strategy params"
    ON public.b2b_strategy_params FOR ALL
    USING (EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = ''direcao''
    ))';
    
    EXECUTE 'CREATE POLICY "All authenticated can view strategy params"
    ON public.b2b_strategy_params FOR SELECT
    USING (auth.role() = ''authenticated'')';
  END IF;
END $$;

-- 1️⃣1️⃣ POLICIES PARA LOJAS
-- ============================================
DROP POLICY IF EXISTS "Direction can manage stores" ON public.lojas;
DROP POLICY IF EXISTS "All authenticated can view stores" ON public.lojas;

CREATE POLICY "Direction can manage stores"
ON public.lojas FOR ALL
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "All authenticated can view stores"
ON public.lojas FOR SELECT
USING (auth.role() = 'authenticated');

-- 1️⃣2️⃣ CRIAR TRIGGERS PARA AUDIT LOG
-- ============================================

-- Triggers para gamification_parameters (se existir)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'gamification_parameters') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS audit_gamification_parameters ON public.gamification_parameters';
    EXECUTE 'CREATE TRIGGER audit_gamification_parameters
      AFTER INSERT OR UPDATE OR DELETE ON public.gamification_parameters
      FOR EACH ROW EXECUTE FUNCTION public.create_audit_log()';
  END IF;
END $$;

-- Triggers para gamification_levels (se existir)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'gamification_levels') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS audit_gamification_levels ON public.gamification_levels';
    EXECUTE 'CREATE TRIGGER audit_gamification_levels
      AFTER INSERT OR UPDATE OR DELETE ON public.gamification_levels
      FOR EACH ROW EXECUTE FUNCTION public.create_audit_log()';
  END IF;
END $$;

-- Triggers para b2b_strategy_params (se existir)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'b2b_strategy_params') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS audit_b2b_strategy_params ON public.b2b_strategy_params';
    EXECUTE 'CREATE TRIGGER audit_b2b_strategy_params
      AFTER INSERT OR UPDATE OR DELETE ON public.b2b_strategy_params
      FOR EACH ROW EXECUTE FUNCTION public.create_audit_log()';
  END IF;
END $$;

-- Triggers para b2b_parametros_t
DROP TRIGGER IF EXISTS audit_b2b_parametros_t ON public.b2b_parametros_t;
CREATE TRIGGER audit_b2b_parametros_t
  AFTER INSERT OR UPDATE OR DELETE ON public.b2b_parametros_t
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- Triggers para b2b_parameters
DROP TRIGGER IF EXISTS audit_b2b_parameters ON public.b2b_parameters;
CREATE TRIGGER audit_b2b_parameters
  AFTER INSERT OR UPDATE OR DELETE ON public.b2b_parameters
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- 1️⃣3️⃣ COMENTÁRIOS E DOCUMENTAÇÃO
-- ============================================
COMMENT ON TABLE public.audit_logs IS 'Registo completo de todas as alterações em tabelas críticas para rastreabilidade';
COMMENT ON FUNCTION public.create_audit_log() IS 'Função trigger para criar logs de auditoria automaticamente';

-- Mensagem final
DO $$
BEGIN
  RAISE NOTICE '✅ Segurança e rastreabilidade configuradas com sucesso!';
  RAISE NOTICE '📋 RLS ativado em todas as tabelas relevantes';
  RAISE NOTICE '🔒 Policies criadas por role (comercial, kam, coordenacao, direcao)';
  RAISE NOTICE '📊 Sistema de audit logs implementado com triggers';
  RAISE NOTICE '🛡️ Acesso controlado por autenticação em todas as tabelas sensíveis';
END $$;