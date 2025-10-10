-- ============================================
-- CORREÇÃO: Coordenação tem visão GLOBAL (v3 - CORRIGIDA)
-- ============================================

-- 1. Atualizar RLS para rede_mgm
DROP POLICY IF EXISTS "Comerciais/KAMs podem ver a sua rede" ON rede_mgm;
DROP POLICY IF EXISTS "Coordenação pode ver contactos da sua loja" ON rede_mgm;
DROP POLICY IF EXISTS "Direção pode ver todos os contactos" ON rede_mgm;
DROP POLICY IF EXISTS "Comerciais/KAMs podem gerir a sua rede" ON rede_mgm;
DROP POLICY IF EXISTS "Coordenação pode gerir contactos da sua loja" ON rede_mgm;
DROP POLICY IF EXISTS "Direção pode gerir todos os contactos" ON rede_mgm;
DROP POLICY IF EXISTS "Coordenação tem visão GLOBAL de todos os contactos" ON rede_mgm;
DROP POLICY IF EXISTS "Coordenação pode gerir GLOBALMENTE todos os contactos" ON rede_mgm;
DROP POLICY IF EXISTS "Direção tem visão GLOBAL de todos os contactos" ON rede_mgm;
DROP POLICY IF EXISTS "Direção pode gerir GLOBALMENTE todos os contactos" ON rede_mgm;

-- Políticas corrigidas para rede_mgm
CREATE POLICY "Comerciais/KAMs podem ver a sua rede" ON rede_mgm
  FOR SELECT
  USING (comercial_id = auth.uid());

CREATE POLICY "Coordenação tem visão GLOBAL de todos os contactos" ON rede_mgm
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'coordenacao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Direção tem visão GLOBAL de todos os contactos" ON rede_mgm
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'direcao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Comerciais/KAMs podem gerir a sua rede" ON rede_mgm
  FOR ALL
  USING (comercial_id = auth.uid());

CREATE POLICY "Coordenação pode gerir GLOBALMENTE todos os contactos" ON rede_mgm
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'coordenacao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Direção pode gerir GLOBALMENTE todos os contactos" ON rede_mgm
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'direcao' AND p.estado = 'ativo'
    )
  );

-- 2. Atualizar RLS para registos_diarios (USA user_id!)
DROP POLICY IF EXISTS "comerciais_kam_insert_proprio" ON registos_diarios;
DROP POLICY IF EXISTS "comerciais_kam_select_proprio" ON registos_diarios;
DROP POLICY IF EXISTS "coordenacao_select_loja" ON registos_diarios;
DROP POLICY IF EXISTS "coordenacao_update_loja" ON registos_diarios;
DROP POLICY IF EXISTS "direcao_select_all" ON registos_diarios;
DROP POLICY IF EXISTS "Comerciais/KAMs podem criar os seus registos" ON registos_diarios;
DROP POLICY IF EXISTS "Comerciais/KAMs podem ver os seus registos" ON registos_diarios;
DROP POLICY IF EXISTS "Coordenação tem visão GLOBAL de todos os registos" ON registos_diarios;
DROP POLICY IF EXISTS "Coordenação pode gerir GLOBALMENTE todos os registos" ON registos_diarios;
DROP POLICY IF EXISTS "Direção tem visão GLOBAL de todos os registos" ON registos_diarios;

CREATE POLICY "Comerciais/KAMs podem criar os seus registos" ON registos_diarios
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Comerciais/KAMs podem ver os seus registos" ON registos_diarios
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Coordenação tem visão GLOBAL de todos os registos" ON registos_diarios
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'coordenacao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Coordenação pode gerir GLOBALMENTE todos os registos" ON registos_diarios
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'coordenacao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Direção tem visão GLOBAL de todos os registos" ON registos_diarios
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'direcao' AND p.estado = 'ativo'
    )
  );

-- 3. Atualizar RLS para tarefas_comerciais (USA comercial_id)
DROP POLICY IF EXISTS "Comerciais podem ver as suas tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Coordenação pode ver tarefas da sua loja" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Direção pode ver todas as tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Comerciais podem gerir as suas tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Coordenação pode gerir tarefas da sua loja" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Comerciais/KAMs podem ver as suas tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Coordenação tem visão GLOBAL de todas as tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Direção tem visão GLOBAL de todas as tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Comerciais/KAMs podem gerir as suas tarefas" ON tarefas_comerciais;
DROP POLICY IF EXISTS "Coordenação pode gerir GLOBALMENTE todas as tarefas" ON tarefas_comerciais;

CREATE POLICY "Comerciais/KAMs podem ver as suas tarefas" ON tarefas_comerciais
  FOR SELECT
  USING (comercial_id = auth.uid());

CREATE POLICY "Coordenação tem visão GLOBAL de todas as tarefas" ON tarefas_comerciais
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'coordenacao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Direção tem visão GLOBAL de todas as tarefas" ON tarefas_comerciais
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'direcao' AND p.estado = 'ativo'
    )
  );

CREATE POLICY "Comerciais/KAMs podem gerir as suas tarefas" ON tarefas_comerciais
  FOR ALL
  USING (comercial_id = auth.uid());

CREATE POLICY "Coordenação pode gerir GLOBALMENTE todas as tarefas" ON tarefas_comerciais
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'coordenacao' AND p.estado = 'ativo'
    )
  );

-- 4. Atualizar views para coordenação GLOBAL

-- Recriar mgm_stats_by_store sem filtro de loja
DROP VIEW IF EXISTS mgm_stats_by_store;
CREATE OR REPLACE VIEW mgm_stats_by_store AS
SELECT 
  l.id as loja_id,
  l.nome as loja_nome,
  COUNT(DISTINCT rm.id) as total_contactos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'em_contacto' THEN rm.id END) as em_contacto,
  COUNT(DISTINCT CASE WHEN rm.estado = 'nao_contactado' THEN rm.id END) as nao_contactados,
  COUNT(DISTINCT CASE WHEN rm.estado = 'perdido' THEN rm.id END) as perdidos,
  COUNT(DISTINCT CASE WHEN rm.validacao_estado = 'pendente' THEN rm.id END) as pendentes_validacao,
  COUNT(DISTINCT CASE WHEN rm.validacao_estado = 'rejeitado' THEN rm.id END) as rejeitados,
  COUNT(DISTINCT CASE WHEN rm.created_at > now() - interval '7 days' THEN rm.id END) as novos_ultimos_7_dias,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' AND rm.updated_at > now() - interval '30 days' THEN rm.id END) as conversoes_ultimos_30_dias,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' AND rm.updated_at < now() - interval '60 days' THEN rm.id END) as redes_inativas,
  CASE 
    WHEN COUNT(DISTINCT rm.id) > 0 THEN 
      ROUND((COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END)::numeric / COUNT(DISTINCT rm.id)::numeric) * 100, 2)
    ELSE 0
  END as taxa_conversao,
  COUNT(DISTINCT CASE WHEN tc.estado = 'pendente' THEN tc.id END) as tarefas_pendentes,
  COUNT(DISTINCT CASE WHEN tc.estado = 'pendente' AND tc.prazo < now() THEN tc.id END) as tarefas_expiradas
FROM lojas l
LEFT JOIN lojas_colaboradores lc ON lc.loja_id = l.id
LEFT JOIN profiles p ON p.id = lc.colaborador_id
LEFT JOIN rede_mgm rm ON rm.comercial_id = p.user_id
LEFT JOIN tarefas_comerciais tc ON tc.comercial_id = p.user_id AND tc.tipo = 'contactar_mgm'
GROUP BY l.id, l.nome;

-- 5. Criar view para ranking GLOBAL de comerciais (coordenação)
DROP VIEW IF EXISTS mgm_ranking_comerciais_global;
CREATE OR REPLACE VIEW mgm_ranking_comerciais_global AS
SELECT 
  p.user_id,
  p.nome,
  l.id as loja_id,
  l.nome as loja_nome,
  COUNT(DISTINCT rm.id) as total_contactos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos,
  CASE 
    WHEN COUNT(DISTINCT rm.id) > 0 THEN 
      ROUND((COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END)::numeric / COUNT(DISTINCT rm.id)::numeric) * 100, 2)
    ELSE 0
  END as taxa_conversao,
  COUNT(DISTINCT CASE WHEN rm.created_at > date_trunc('month', now()) THEN rm.id END) as contactos_mes_atual,
  COUNT(DISTINCT rm.pai_contacto_id) as ramificacoes,
  COUNT(DISTINCT CASE WHEN tc.estado = 'concluida' THEN tc.id END) as tarefas_concluidas,
  MAX(rm.created_at) as ultimo_contacto_adicionado
FROM profiles p
LEFT JOIN lojas_colaboradores lc ON lc.colaborador_id = p.id
LEFT JOIN lojas l ON l.id = lc.loja_id
LEFT JOIN rede_mgm rm ON rm.comercial_id = p.user_id
LEFT JOIN tarefas_comerciais tc ON tc.comercial_id = p.user_id AND tc.tipo = 'contactar_mgm'
WHERE p.role IN ('comercial', 'kam') AND p.estado = 'ativo'
GROUP BY p.user_id, p.nome, l.id, l.nome
ORDER BY taxa_conversao DESC, total_contactos DESC;