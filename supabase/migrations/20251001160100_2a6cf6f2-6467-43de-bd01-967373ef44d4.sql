-- ============================================
-- SUPERMÓDULO REDE MGM - FASE 2 (CORRIGIDO)
-- Coordenação e Direção
-- ============================================

-- 1. Adicionar colunas de validação aos contactos MGM
ALTER TABLE rede_mgm ADD COLUMN IF NOT EXISTS validacao_estado TEXT DEFAULT 'aprovado' 
  CHECK (validacao_estado IN ('pendente', 'aprovado', 'rejeitado'));
ALTER TABLE rede_mgm ADD COLUMN IF NOT EXISTS validado_por UUID REFERENCES profiles(user_id);
ALTER TABLE rede_mgm ADD COLUMN IF NOT EXISTS data_validacao TIMESTAMP WITH TIME ZONE;
ALTER TABLE rede_mgm ADD COLUMN IF NOT EXISTS motivo_rejeicao TEXT;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_rede_mgm_validacao ON rede_mgm(validacao_estado);

-- 2. Criar tabela de parâmetros MGM (parametrização estratégica)
CREATE TABLE IF NOT EXISTS mgm_parametros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prazo_contacto_inicial_horas INTEGER NOT NULL DEFAULT 48,
  prazo_expansao_rede_horas INTEGER NOT NULL DEFAULT 168,
  prazo_follow_up_perda_horas INTEGER NOT NULL DEFAULT 72,
  prazo_reativacao_horas INTEGER NOT NULL DEFAULT 24,
  num_contactos_expansao INTEGER NOT NULL DEFAULT 2,
  dias_inatividade_reativacao INTEGER NOT NULL DEFAULT 14,
  contactos_convertidos_por_peca INTEGER NOT NULL DEFAULT 3,
  tarefas_concluidas_por_progresso INTEGER NOT NULL DEFAULT 5,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES profiles(user_id)
);

-- RLS para mgm_parametros
ALTER TABLE mgm_parametros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Direção pode gerenciar parâmetros MGM"
ON mgm_parametros FOR ALL
USING (EXISTS (
  SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'direcao'
));

CREATE POLICY "Todos podem ler parâmetros MGM ativos"
ON mgm_parametros FOR SELECT
USING (ativo = true);

-- 3. View: Estatísticas MGM por Loja (para Coordenação)
CREATE OR REPLACE VIEW mgm_stats_by_store AS
SELECT
  lc.loja_id,
  l.nome as loja_nome,
  COUNT(DISTINCT rm.id) as total_contactos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'em_contacto' THEN rm.id END) as em_contacto,
  COUNT(DISTINCT CASE WHEN rm.estado = 'nao_contactado' THEN rm.id END) as nao_contactados,
  COUNT(DISTINCT CASE WHEN rm.estado = 'sem_interesse' THEN rm.id END) as perdidos,
  COUNT(DISTINCT CASE WHEN rm.validacao_estado = 'pendente' THEN rm.id END) as pendentes_validacao,
  COUNT(DISTINCT CASE WHEN rm.validacao_estado = 'rejeitado' THEN rm.id END) as rejeitados,
  COUNT(DISTINCT CASE WHEN rm.created_at > (now() - INTERVAL '7 days') THEN rm.id END) as novos_ultimos_7_dias,
  COUNT(DISTINCT CASE WHEN rm.created_at > (now() - INTERVAL '30 days') AND rm.estado = 'convertido' THEN rm.id END) as conversoes_ultimos_30_dias,
  COUNT(DISTINCT CASE WHEN rm.updated_at < (now() - INTERVAL '30 days') AND rm.estado IN ('nao_contactado', 'em_contacto') THEN rm.id END) as redes_inativas,
  ROUND(
    CASE WHEN COUNT(DISTINCT rm.id) > 0 
    THEN (COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END)::NUMERIC / COUNT(DISTINCT rm.id)::NUMERIC) * 100
    ELSE 0 END, 2
  ) as taxa_conversao,
  COUNT(DISTINCT tc.id) FILTER (WHERE tc.estado = 'pendente') as tarefas_pendentes,
  COUNT(DISTINCT tc.id) FILTER (WHERE tc.estado = 'expirada') as tarefas_expiradas
FROM rede_mgm rm
JOIN profiles p ON p.user_id = rm.comercial_id
JOIN lojas_colaboradores lc ON lc.colaborador_id = p.id
JOIN lojas l ON l.id = lc.loja_id
LEFT JOIN tarefas_comerciais tc ON tc.contacto_mgm_id = rm.id
WHERE rm.validacao_estado != 'rejeitado'
GROUP BY lc.loja_id, l.nome;

-- 4. View: Ranking de Comerciais por Eficácia MGM (para Coordenação)
CREATE OR REPLACE VIEW mgm_ranking_comerciais AS
SELECT
  p.user_id,
  p.nome,
  lc.loja_id,
  COUNT(DISTINCT rm.id) as total_contactos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos,
  ROUND(
    CASE WHEN COUNT(DISTINCT rm.id) > 0 
    THEN (COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END)::NUMERIC / COUNT(DISTINCT rm.id)::NUMERIC) * 100
    ELSE 0 END, 2
  ) as taxa_conversao,
  COUNT(DISTINCT CASE WHEN rm.created_at > (now() - INTERVAL '30 days') THEN rm.id END) as contactos_mes_atual,
  COUNT(DISTINCT CASE WHEN rm.pai_contacto_id IS NOT NULL THEN rm.id END) as ramificacoes,
  COUNT(DISTINCT tc.id) FILTER (WHERE tc.estado = 'concluida') as tarefas_concluidas,
  MAX(rm.created_at) as ultimo_contacto_adicionado
FROM profiles p
LEFT JOIN lojas_colaboradores lc ON lc.colaborador_id = p.id
LEFT JOIN rede_mgm rm ON rm.comercial_id = p.user_id AND rm.validacao_estado != 'rejeitado'
LEFT JOIN tarefas_comerciais tc ON tc.contacto_mgm_id = rm.id
WHERE p.role IN ('comercial', 'kam')
GROUP BY p.user_id, p.nome, lc.loja_id
ORDER BY taxa_conversao DESC, total_contactos DESC;

-- 5. View: Estatísticas Globais MGM (para Direção)
CREATE OR REPLACE VIEW mgm_stats_global AS
SELECT
  COUNT(DISTINCT rm.id) as total_contactos_global,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos_global,
  COUNT(DISTINCT CASE WHEN rm.validacao_estado = 'pendente' THEN rm.id END) as pendentes_validacao_global,
  ROUND(
    CASE WHEN COUNT(DISTINCT rm.id) > 0 
    THEN (COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END)::NUMERIC / COUNT(DISTINCT rm.id)::NUMERIC) * 100
    ELSE 0 END, 2
  ) as taxa_conversao_global,
  COUNT(DISTINCT CASE WHEN rm.created_at > (now() - INTERVAL '30 days') THEN rm.id END) as novos_ultimos_30_dias,
  COUNT(DISTINCT CASE WHEN rm.updated_at < (now() - INTERVAL '60 days') AND rm.estado IN ('nao_contactado', 'em_contacto') THEN rm.id END) as redes_mortas,
  COUNT(DISTINCT lc.loja_id) as lojas_ativas,
  COUNT(DISTINCT CASE WHEN rm.origem = 'mgm' THEN rm.id END) as origem_mgm,
  COUNT(DISTINCT CASE WHEN rm.origem = 'social' THEN rm.id END) as origem_social,
  COUNT(DISTINCT CASE WHEN rm.origem = 'contrato' THEN rm.id END) as origem_contrato,
  COUNT(DISTINCT CASE WHEN rm.origem = 'direto' THEN rm.id END) as origem_direto,
  COALESCE(AVG(EXTRACT(EPOCH FROM (rm.data_conversao - rm.created_at))/86400) FILTER (WHERE rm.estado = 'convertido'), 0)::INTEGER as dias_medio_conversao
FROM rede_mgm rm
JOIN profiles p ON p.user_id = rm.comercial_id
LEFT JOIN lojas_colaboradores lc ON lc.colaborador_id = p.id
WHERE rm.validacao_estado != 'rejeitado';

-- 6. View: Evolução Temporal MGM (para relatórios)
CREATE OR REPLACE VIEW mgm_evolucao_temporal AS
SELECT
  DATE_TRUNC('week', rm.created_at) as semana,
  DATE_TRUNC('month', rm.created_at) as mes,
  COUNT(DISTINCT rm.id) as novos_contactos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos,
  COUNT(DISTINCT rm.comercial_id) as comerciais_ativos,
  lc.loja_id
FROM rede_mgm rm
JOIN profiles p ON p.user_id = rm.comercial_id
LEFT JOIN lojas_colaboradores lc ON lc.colaborador_id = p.id
WHERE rm.validacao_estado != 'rejeitado'
  AND rm.created_at >= (now() - INTERVAL '6 months')
GROUP BY DATE_TRUNC('week', rm.created_at), DATE_TRUNC('month', rm.created_at), lc.loja_id
ORDER BY semana DESC;

-- 7. Função para validar contacto MGM (Coordenação)
CREATE OR REPLACE FUNCTION validar_contacto_mgm(
  p_contacto_id UUID,
  p_estado TEXT,
  p_motivo_rejeicao TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comercial_id UUID;
  v_loja_id UUID;
  v_user_loja_id UUID;
  v_result JSONB;
BEGIN
  -- Verificar se é coordenação
  SELECT lc.loja_id INTO v_user_loja_id
  FROM profiles p
  JOIN lojas_colaboradores lc ON lc.colaborador_id = p.id
  WHERE p.user_id = auth.uid() AND p.role = 'coordenacao'
  LIMIT 1;
  
  IF v_user_loja_id IS NULL THEN
    RAISE EXCEPTION 'Apenas coordenação pode validar contactos';
  END IF;
  
  -- Verificar se o contacto é da mesma loja
  SELECT rm.comercial_id, lc2.loja_id INTO v_comercial_id, v_loja_id
  FROM rede_mgm rm
  JOIN profiles p2 ON p2.user_id = rm.comercial_id
  JOIN lojas_colaboradores lc2 ON lc2.colaborador_id = p2.id
  WHERE rm.id = p_contacto_id
  LIMIT 1;
  
  IF v_loja_id != v_user_loja_id THEN
    RAISE EXCEPTION 'Contacto não pertence à tua loja';
  END IF;
  
  -- Atualizar validação
  UPDATE rede_mgm
  SET 
    validacao_estado = p_estado,
    validado_por = auth.uid(),
    data_validacao = now(),
    motivo_rejeicao = p_motivo_rejeicao
  WHERE id = p_contacto_id;
  
  -- Retornar resultado
  SELECT jsonb_build_object(
    'contacto_id', p_contacto_id,
    'estado', p_estado,
    'validado_por', auth.uid(),
    'data_validacao', now()
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- 8. Atualizar RLS para considerar validação e lojas
DROP POLICY IF EXISTS "Comerciais e KAMs veem própria rede MGM" ON rede_mgm;
DROP POLICY IF EXISTS "Coordenação vê própria rede MGM" ON rede_mgm;
DROP POLICY IF EXISTS "Direção vê toda rede MGM" ON rede_mgm;

CREATE POLICY "Comerciais e KAMs veem própria rede MGM"
ON rede_mgm FOR SELECT
USING (
  comercial_id = auth.uid()
);

-- Coordenação vê apenas contactos da sua loja
CREATE POLICY "Coordenação vê e gere contactos da sua loja"
ON rede_mgm FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles p1
    JOIN lojas_colaboradores lc1 ON lc1.colaborador_id = p1.id
    JOIN profiles p2 ON p2.user_id = rede_mgm.comercial_id
    JOIN lojas_colaboradores lc2 ON lc2.colaborador_id = p2.id
    WHERE p1.user_id = auth.uid() 
      AND p1.role = 'coordenacao'
      AND lc1.loja_id = lc2.loja_id
  )
);

-- Direção vê tudo
CREATE POLICY "Direção vê e gere todos os contactos MGM"
ON rede_mgm FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid() AND profiles.role = 'direcao'
  )
);

-- 9. Comentários para documentação
COMMENT ON VIEW mgm_stats_by_store IS 'Estatísticas MGM agregadas por loja (Coordenação)';
COMMENT ON VIEW mgm_ranking_comerciais IS 'Ranking de comerciais por eficácia MGM (Coordenação)';
COMMENT ON VIEW mgm_stats_global IS 'Estatísticas globais MGM todas as lojas (Direção)';
COMMENT ON VIEW mgm_evolucao_temporal IS 'Evolução temporal de contactos MGM para gráficos';
COMMENT ON FUNCTION validar_contacto_mgm IS 'Permite coordenação aprovar/rejeitar contactos MGM';
COMMENT ON TABLE mgm_parametros IS 'Parâmetros estratégicos do sistema MGM (configurável pela Direção)';