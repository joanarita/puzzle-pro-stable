-- ============================================
-- SEGURANÇA E AUDIT LOGS - VERSÃO CONSERVADORA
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

-- 3️⃣ TRIGGERS PARA TABELAS PRINCIPAIS
-- ============================================

-- b2b_parameters
DROP TRIGGER IF EXISTS audit_b2b_parameters ON public.b2b_parameters;
CREATE TRIGGER audit_b2b_parameters
  AFTER INSERT OR UPDATE OR DELETE ON public.b2b_parameters
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- b2b_parametros_t
DROP TRIGGER IF EXISTS audit_b2b_parametros_t ON public.b2b_parametros_t;
CREATE TRIGGER audit_b2b_parametros_t
  AFTER INSERT OR UPDATE OR DELETE ON public.b2b_parametros_t
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- b2b_strategy_params
DROP TRIGGER IF EXISTS audit_b2b_strategy_params ON public.b2b_strategy_params;
CREATE TRIGGER audit_b2b_strategy_params
  AFTER INSERT OR UPDATE OR DELETE ON public.b2b_strategy_params
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- gamification_parameters
DROP TRIGGER IF EXISTS audit_gamification_parameters ON public.gamification_parameters;
CREATE TRIGGER audit_gamification_parameters
  AFTER INSERT OR UPDATE OR DELETE ON public.gamification_parameters
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- gamification_levels
DROP TRIGGER IF EXISTS audit_gamification_levels ON public.gamification_levels;
CREATE TRIGGER audit_gamification_levels
  AFTER INSERT OR UPDATE OR DELETE ON public.gamification_levels
  FOR EACH ROW EXECUTE FUNCTION public.create_audit_log();

-- 4️⃣ COMENTÁRIOS
-- ============================================
COMMENT ON TABLE public.audit_logs IS 'Registo completo de todas as alterações em tabelas críticas para rastreabilidade';
COMMENT ON FUNCTION public.create_audit_log() IS 'Função trigger para criar logs de auditoria automaticamente';

-- Mensagem final
DO $$
BEGIN
  RAISE NOTICE '✅ Sistema de audit logs configurado com sucesso!';
  RAISE NOTICE '📊 Triggers criados para rastreamento automático de alterações';
  RAISE NOTICE '🔒 Apenas Direção pode visualizar logs de auditoria';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Tabelas monitorizadas:';
  RAISE NOTICE '  - b2b_parameters';
  RAISE NOTICE '  - b2b_parametros_t';
  RAISE NOTICE '  - b2b_strategy_params';
  RAISE NOTICE '  - gamification_parameters';
  RAISE NOTICE '  - gamification_levels';
END $$;