-- Create simplified views for B2C registration support

-- View: Monthly contracts by comercial
CREATE OR REPLACE VIEW view_registos_comercial AS
SELECT 
  rd.user_id as comercial_id,
  p.nome as comercial_nome,
  DATE_TRUNC('month', rd.data_registo) as mes,
  SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total_contratos,
  SUM(rd.contratos_energia) as total_energia,
  SUM(rd.contratos_gas) as total_gas,
  SUM(rd.contratos_solares) as total_solares,
  SUM(rd.num_at) as total_at,
  SUM(rd.origem_direto) as origem_direto,
  SUM(rd.origem_mgm) as origem_mgm,
  SUM(rd.origem_parceiro_social) as origem_parceiro_social,
  SUM(rd.origem_parceiro_contrato) as origem_parceiro_contrato,
  COUNT(*) as dias_registados,
  AVG(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as media_diaria
FROM registos_diarios rd
JOIN profiles p ON p.user_id = rd.user_id
WHERE rd.status = 'aprovado'
GROUP BY rd.user_id, p.nome, DATE_TRUNC('month', rd.data_registo);

-- View: Monthly contracts by KAM (own + substitutions + MGM)
CREATE OR REPLACE VIEW view_registos_kam AS
SELECT 
  rd.user_id as kam_id,
  p.nome as kam_nome,
  DATE_TRUNC('month', rd.data_registo) as mes,
  SUM(CASE WHEN rd.substituicao_ativa = false THEN (rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) ELSE 0 END) as contratos_proprios,
  SUM(CASE WHEN rd.substituicao_ativa = true THEN (rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) ELSE 0 END) as contratos_substituicao,
  SUM(rd.origem_mgm) as contratos_mgm,
  SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total_contratos,
  COUNT(*) as dias_registados,
  AVG(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as media_diaria
FROM registos_diarios rd
JOIN profiles p ON p.user_id = rd.user_id
WHERE rd.status = 'aprovado' AND p.role IN ('kam', 'comercial')
GROUP BY rd.user_id, p.nome, DATE_TRUNC('month', rd.data_registo);

-- View: Store totals with validation state (for coordination)
CREATE OR REPLACE VIEW view_registos_coord AS
SELECT 
  rd.loja_nome as loja_nome,
  DATE_TRUNC('month', rd.data_registo) as mes,
  SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total_contratos,
  COUNT(CASE WHEN rd.status = 'pendente' THEN 1 END) as registos_pendentes,
  COUNT(CASE WHEN rd.status = 'aprovado' THEN 1 END) as registos_aprovados,
  COUNT(CASE WHEN rd.status = 'rejeitado' THEN 1 END) as registos_rejeitados,
  COUNT(*) as total_registos,
  AVG(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as media_diaria_loja
FROM registos_diarios rd
JOIN profiles p ON p.user_id = rd.user_id
WHERE rd.loja_nome IS NOT NULL
GROUP BY rd.loja_nome, DATE_TRUNC('month', rd.data_registo);

-- View: Global view for direction (monthly comparisons)
CREATE OR REPLACE VIEW view_registos_direcao AS
WITH monthly_data AS (
  SELECT 
    DATE_TRUNC('month', rd.data_registo) as mes,
    SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total_contratos,
    SUM(rd.contratos_energia) as total_energia,
    SUM(rd.contratos_gas) as total_gas,
    SUM(rd.contratos_solares) as total_solares,
    SUM(rd.num_at) as total_at,
    COUNT(DISTINCT rd.user_id) as comerciais_ativos,
    AVG(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as media_diaria_global
  FROM registos_diarios rd
  WHERE rd.status = 'aprovado'
  GROUP BY DATE_TRUNC('month', rd.data_registo)
)
SELECT 
  md.mes,
  md.total_contratos,
  md.total_energia,
  md.total_gas,
  md.total_solares,
  md.total_at,
  md.comerciais_ativos,
  md.media_diaria_global,
  LAG(md.total_contratos) OVER (ORDER BY md.mes) as mes_anterior,
  CASE 
    WHEN LAG(md.total_contratos) OVER (ORDER BY md.mes) IS NOT NULL AND LAG(md.total_contratos) OVER (ORDER BY md.mes) > 0
    THEN ROUND(((md.total_contratos - LAG(md.total_contratos) OVER (ORDER BY md.mes))::numeric / LAG(md.total_contratos) OVER (ORDER BY md.mes)::numeric * 100), 2)
    ELSE NULL
  END as crescimento_percentual
FROM monthly_data md;

-- Function: Calculate monthly forecast
CREATE OR REPLACE FUNCTION fn_calcular_previsao_mensal(p_user_id UUID)
RETURNS TABLE (
  previsao_contratos INTEGER,
  media_diaria NUMERIC,
  dias_registados INTEGER,
  dias_restantes INTEGER,
  ritmo TEXT
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_media NUMERIC;
  v_dias_registados INTEGER;
  v_dias_no_mes INTEGER;
  v_dias_restantes INTEGER;
  v_previsao INTEGER;
  v_ritmo TEXT;
BEGIN
  SELECT EXTRACT(DAY FROM DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::INTEGER
  INTO v_dias_no_mes;
  
  SELECT 
    COALESCE(AVG(contratos_energia + contratos_gas + contratos_solares), 0),
    COUNT(*)
  INTO v_media, v_dias_registados
  FROM registos_diarios
  WHERE user_id = p_user_id
    AND DATE_TRUNC('month', data_registo) = DATE_TRUNC('month', CURRENT_DATE)
    AND status = 'aprovado';
  
  v_dias_restantes := v_dias_no_mes - v_dias_registados;
  v_previsao := ROUND(v_media * v_dias_no_mes);
  
  IF v_previsao < 63 THEN
    v_ritmo := 'abaixo_minimo';
  ELSIF v_previsao >= 63 AND v_previsao < 102 THEN
    v_ritmo := 'positivo';
  ELSE
    v_ritmo := 'excelente';
  END IF;
  
  RETURN QUERY SELECT v_previsao, v_media, v_dias_registados, v_dias_restantes, v_ritmo;
END;
$$;

-- Function: Get threshold feedback
CREATE OR REPLACE FUNCTION fn_threshold_feedback(p_user_id UUID)
RETURNS TABLE (
  contratos_atuais INTEGER,
  percentual_63 NUMERIC,
  percentual_102 NUMERIC,
  status_threshold TEXT,
  mensagem TEXT
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_contratos INTEGER;
  v_perc_63 NUMERIC;
  v_perc_102 NUMERIC;
  v_status TEXT;
  v_mensagem TEXT;
BEGIN
  SELECT COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0)
  INTO v_contratos
  FROM registos_diarios
  WHERE user_id = p_user_id
    AND DATE_TRUNC('month', data_registo) = DATE_TRUNC('month', CURRENT_DATE)
    AND status = 'aprovado';
  
  v_perc_63 := ROUND((v_contratos::NUMERIC / 63) * 100, 2);
  v_perc_102 := ROUND((v_contratos::NUMERIC / 102) * 100, 2);
  
  IF v_contratos = 0 THEN
    v_status := 'sem_producao';
    v_mensagem := 'Ainda não tens produção registada este mês. Vamos a isso!';
  ELSIF v_contratos < 63 THEN
    v_status := 'abaixo_minimo';
    v_mensagem := 'Continua! Ainda não atingiste o patamar positivo (63 contratos).';
  ELSIF v_contratos >= 63 AND v_contratos < 102 THEN
    v_status := 'positivo';
    v_mensagem := 'Boa! Produção positiva. Mantém o ritmo para chegar ao patamar excelente (102).';
  ELSE
    v_status := 'excelente';
    v_mensagem := 'Extraordinário! A tua produção já está em nível de excelência.';
  END IF;
  
  RETURN QUERY SELECT v_contratos, v_perc_63, v_perc_102, v_status, v_mensagem;
END;
$$;

-- Function: Get ranking
CREATE OR REPLACE FUNCTION fn_ranking(p_user_id UUID, p_nivel TEXT DEFAULT 'loja')
RETURNS TABLE (
  posicao INTEGER,
  total_posicoes INTEGER,
  percentil NUMERIC
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_loja_nome TEXT;
  v_posicao INTEGER;
  v_total INTEGER;
  v_percentil NUMERIC;
BEGIN
  SELECT loja_nome INTO v_loja_nome
  FROM registos_diarios
  WHERE user_id = p_user_id
  ORDER BY data_registo DESC
  LIMIT 1;
  
  IF p_nivel = 'loja' AND v_loja_nome IS NOT NULL THEN
    WITH ranking AS (
      SELECT 
        user_id,
        SUM(contratos_energia + contratos_gas + contratos_solares) as total,
        ROW_NUMBER() OVER (ORDER BY SUM(contratos_energia + contratos_gas + contratos_solares) DESC) as pos
      FROM registos_diarios rd
      WHERE DATE_TRUNC('month', data_registo) = DATE_TRUNC('month', CURRENT_DATE)
        AND status = 'aprovado'
        AND loja_nome = v_loja_nome
      GROUP BY user_id
    )
    SELECT pos, COUNT(*) OVER ()
    INTO v_posicao, v_total
    FROM ranking
    WHERE user_id = p_user_id;
  ELSE
    WITH ranking AS (
      SELECT 
        user_id,
        SUM(contratos_energia + contratos_gas + contratos_solares) as total,
        ROW_NUMBER() OVER (ORDER BY SUM(contratos_energia + contratos_gas + contratos_solares) DESC) as pos
      FROM registos_diarios
      WHERE DATE_TRUNC('month', data_registo) = DATE_TRUNC('month', CURRENT_DATE)
        AND status = 'aprovado'
      GROUP BY user_id
    )
    SELECT pos, COUNT(*) OVER ()
    INTO v_posicao, v_total
    FROM ranking
    WHERE user_id = p_user_id;
  END IF;
  
  IF v_total > 0 THEN
    v_percentil := ROUND((1 - ((v_posicao - 1)::NUMERIC / v_total::NUMERIC)) * 100, 2);
  ELSE
    v_percentil := 0;
  END IF;
  
  RETURN QUERY SELECT 
    COALESCE(v_posicao, v_total + 1)::INTEGER, 
    COALESCE(v_total, 0)::INTEGER, 
    COALESCE(v_percentil, 0);
END;
$$;

-- Grant necessary permissions
GRANT SELECT ON view_registos_comercial TO authenticated;
GRANT SELECT ON view_registos_kam TO authenticated;
GRANT SELECT ON view_registos_coord TO authenticated;
GRANT SELECT ON view_registos_direcao TO authenticated;