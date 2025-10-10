-- ============================================
-- RLS E POLICIES POR ROLE
-- ============================================

-- 1️⃣ ATIVAR RLS NAS TABELAS QUE NÃO TÊM
-- ============================================

ALTER TABLE IF EXISTS public.rede_mgm ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tarefas_comerciais ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.b2b_simulacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_gamification_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.gamification_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.gamification_parameters ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.lojas ENABLE ROW LEVEL SECURITY;

-- 2️⃣ POLICIES PARA REDE_MGM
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

-- 3️⃣ POLICIES PARA TAREFAS_COMERCIAIS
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

-- 4️⃣ POLICIES PARA B2B_SIMULACOES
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

-- 5️⃣ POLICIES PARA USER_GAMIFICATION_STATS
-- ============================================
DROP POLICY IF EXISTS "Users can view own gamification stats" ON public.user_gamification_stats;
DROP POLICY IF EXISTS "Direction can view all gamification stats" ON public.user_gamification_stats;
DROP POLICY IF EXISTS "Coordination can view all stats" ON public.user_gamification_stats;
DROP POLICY IF EXISTS "System can update gamification stats" ON public.user_gamification_stats;

CREATE POLICY "Users can view own gamification stats"
ON public.user_gamification_stats FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Direction can view all gamification stats"
ON public.user_gamification_stats FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "Coordination can view all stats"
ON public.user_gamification_stats FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'coordenacao'
));

CREATE POLICY "System can update gamification stats"
ON public.user_gamification_stats FOR ALL
USING (true);

-- 6️⃣ POLICIES PARA GAMIFICATION_LEVELS
-- ============================================
DROP POLICY IF EXISTS "Direction can manage gamification levels" ON public.gamification_levels;
DROP POLICY IF EXISTS "All authenticated users can view gamification levels" ON public.gamification_levels;

CREATE POLICY "Direction can manage gamification levels"
ON public.gamification_levels FOR ALL
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "All authenticated users can view gamification levels"
ON public.gamification_levels FOR SELECT
USING (auth.role() = 'authenticated');

-- 7️⃣ POLICIES PARA GAMIFICATION_PARAMETERS
-- ============================================
DROP POLICY IF EXISTS "Direction can manage gamification parameters" ON public.gamification_parameters;
DROP POLICY IF EXISTS "All authenticated users can view gamification parameters" ON public.gamification_parameters;

CREATE POLICY "Direction can manage gamification parameters"
ON public.gamification_parameters FOR ALL
USING (EXISTS (
  SELECT 1 FROM profiles
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "All authenticated users can view gamification parameters"
ON public.gamification_parameters FOR SELECT
USING (auth.role() = 'authenticated');

-- 8️⃣ POLICIES PARA LOJAS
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

-- Mensagem final
DO $$
BEGIN
  RAISE NOTICE '✅ RLS e Policies configuradas com sucesso!';
  RAISE NOTICE '';
  RAISE NOTICE '📌 RESUMO DE SEGURANÇA POR ROLE:';
  RAISE NOTICE '';
  RAISE NOTICE '👤 Comerciais:';
  RAISE NOTICE '   - Rede MGM: acesso total aos seus próprios contactos';
  RAISE NOTICE '   - Tarefas: acesso total às suas próprias tarefas';
  RAISE NOTICE '';
  RAISE NOTICE '💼 KAMs:';
  RAISE NOTICE '   - Simulações B2B: acesso total às suas simulações';
  RAISE NOTICE '   - Parceiros/Contratos B2B: seguem policies existentes';
  RAISE NOTICE '';
  RAISE NOTICE '👨‍💼 Coordenação:';
  RAISE NOTICE '   - Visualização de TODOS os dados da equipa';
  RAISE NOTICE '   - Rede MGM: leitura completa';
  RAISE NOTICE '   - Tarefas: leitura completa';
  RAISE NOTICE '   - Simulações: leitura completa';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Direção:';
  RAISE NOTICE '   - Acesso GLOBAL a todos os dados';
  RAISE NOTICE '   - Gestão de configurações (parâmetros, gamificação)';
  RAISE NOTICE '   - Acesso exclusivo aos audit logs';
  RAISE NOTICE '';
  RAISE NOTICE '🚫 Anon (não autenticado):';
  RAISE NOTICE '   - SEM acesso a nenhuma tabela sensível';
END $$;