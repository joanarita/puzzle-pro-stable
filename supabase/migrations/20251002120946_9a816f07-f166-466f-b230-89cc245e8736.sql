-- Drop trigger first
DROP TRIGGER IF EXISTS trg_atualizar_puzzle ON registos_diarios;

-- Drop existing functions
DROP FUNCTION IF EXISTS calcular_rankings_comerciais();
DROP FUNCTION IF EXISTS prever_producao_mensal(uuid);
DROP FUNCTION IF EXISTS atualizar_puzzle_por_registo();

-- Complete implementation of calcular_rankings_comerciais function
CREATE FUNCTION calcular_rankings_comerciais()
RETURNS TABLE (
  user_id uuid,
  nome text,
  role text,
  loja_nome text,
  total_contratos integer,
  total_energia integer,
  total_gas integer,
  total_solares integer,
  ranking_loja integer,
  ranking_global integer,
  media_diaria numeric
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  WITH contratos_mes AS (
    SELECT 
      rd.user_id,
      rd.loja_nome,
      SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total,
      SUM(rd.contratos_energia) as energia,
      SUM(rd.contratos_gas) as gas,
      SUM(rd.contratos_solares) as solares,
      COUNT(DISTINCT rd.data_registo) as dias_trabalhados
    FROM registos_diarios rd
    WHERE rd.status = 'aprovado'
      AND DATE_TRUNC('month', rd.data_registo) = DATE_TRUNC('month', CURRENT_DATE)
    GROUP BY rd.user_id, rd.loja_nome
  ),
  ranking_por_loja AS (
    SELECT 
      cm.user_id,
      cm.loja_nome,
      ROW_NUMBER() OVER (PARTITION BY cm.loja_nome ORDER BY cm.total DESC) as rank_loja
    FROM contratos_mes cm
    WHERE cm.loja_nome IS NOT NULL
  ),
  ranking_global AS (
    SELECT 
      cm.user_id,
      ROW_NUMBER() OVER (ORDER BY cm.total DESC) as rank_global
    FROM contratos_mes cm
  )
  SELECT 
    p.user_id,
    p.nome,
    p.role,
    COALESCE(cm.loja_nome, 'Sem Loja') as loja_nome,
    COALESCE(cm.total, 0)::integer as total_contratos,
    COALESCE(cm.energia, 0)::integer as total_energia,
    COALESCE(cm.gas, 0)::integer as total_gas,
    COALESCE(cm.solares, 0)::integer as total_solares,
    COALESCE(rl.rank_loja, 0)::integer as ranking_loja,
    COALESCE(rg.rank_global, 0)::integer as ranking_global,
    CASE 
      WHEN cm.dias_trabalhados > 0 THEN ROUND(cm.total::numeric / cm.dias_trabalhados, 2)
      ELSE 0
    END as media_diaria
  FROM profiles p
  LEFT JOIN contratos_mes cm ON p.user_id = cm.user_id
  LEFT JOIN ranking_por_loja rl ON p.user_id = rl.user_id
  LEFT JOIN ranking_global rg ON p.user_id = rg.user_id
  WHERE p.role IN ('comercial', 'kam')
    AND p.estado = 'ativo'
  ORDER BY COALESCE(cm.total, 0) DESC;
END;
$$;

-- Complete implementation of prever_producao_mensal function
CREATE FUNCTION prever_producao_mensal(p_user_id uuid DEFAULT NULL)
RETURNS TABLE (
  user_id uuid,
  nome text,
  loja_nome text,
  contratos_realizados integer,
  dias_trabalhados integer,
  media_diaria numeric,
  dias_uteis_restantes integer,
  previsao_fim_mes integer,
  mensagem_motivacional text
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_dias_uteis_mes integer;
  v_dias_uteis_passados integer;
  v_dias_uteis_restantes integer;
  v_dia_atual integer;
BEGIN
  v_dias_uteis_mes := 22;
  v_dia_atual := EXTRACT(DAY FROM CURRENT_DATE);
  v_dias_uteis_passados := LEAST(FLOOR(v_dia_atual * 0.7), v_dias_uteis_mes);
  v_dias_uteis_restantes := GREATEST(v_dias_uteis_mes - v_dias_uteis_passados, 0);

  RETURN QUERY
  WITH stats_mes AS (
    SELECT 
      rd.user_id as uid,
      rd.loja_nome,
      SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total,
      COUNT(DISTINCT rd.data_registo) as dias
    FROM registos_diarios rd
    WHERE rd.status = 'aprovado'
      AND DATE_TRUNC('month', rd.data_registo) = DATE_TRUNC('month', CURRENT_DATE)
      AND (p_user_id IS NULL OR rd.user_id = p_user_id)
    GROUP BY rd.user_id, rd.loja_nome
  )
  SELECT 
    p.user_id,
    p.nome,
    COALESCE(sm.loja_nome, 'Sem Loja') as loja_nome,
    COALESCE(sm.total, 0)::integer as contratos_realizados,
    COALESCE(sm.dias, 0)::integer as dias_trabalhados,
    CASE 
      WHEN sm.dias > 0 THEN ROUND(sm.total::numeric / sm.dias, 2)
      ELSE 0
    END as media_diaria,
    v_dias_uteis_restantes as dias_uteis_restantes,
    CASE 
      WHEN sm.dias > 0 THEN ROUND((sm.total::numeric / sm.dias) * v_dias_uteis_mes)::integer
      ELSE 0
    END as previsao_fim_mes,
    CASE 
      WHEN sm.total IS NULL OR sm.total = 0 THEN
        'Vamos começar! Ainda há tempo para brilhar este mês! 💫'
      WHEN sm.dias > 0 AND (sm.total::numeric / sm.dias) >= 2.5 THEN
        'Excelente ritmo! Mantendo este desempenho, vais ultrapassar as expectativas! 🚀'
      WHEN sm.dias > 0 AND (sm.total::numeric / sm.dias) >= 1.5 THEN
        'Bom trabalho! Com consistência, vais atingir ótimos resultados! 💪'
      ELSE
        'Continua focado! Cada dia é uma nova oportunidade para crescer! ⭐'
    END as mensagem_motivacional
  FROM profiles p
  LEFT JOIN stats_mes sm ON p.user_id = sm.uid
  WHERE (p_user_id IS NULL OR p.user_id = p_user_id)
    AND p.role IN ('comercial', 'kam')
    AND p.estado = 'ativo'
  ORDER BY COALESCE(sm.total, 0) DESC;
END;
$$;

-- Complete implementation of atualizar_puzzle_por_registo trigger function
CREATE FUNCTION atualizar_puzzle_por_registo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_total_contratos integer;
  v_pecas_desbloquear integer;
BEGIN
  IF NEW.status = 'aprovado' THEN
    SELECT 
      SUM(contratos_energia + contratos_gas + contratos_solares)
    INTO v_total_contratos
    FROM registos_diarios
    WHERE user_id = NEW.user_id
      AND status = 'aprovado'
      AND DATE_TRUNC('month', data_registo) = DATE_TRUNC('month', NEW.data_registo);

    v_pecas_desbloquear := CASE
      WHEN v_total_contratos >= 50 THEN 4
      WHEN v_total_contratos >= 30 THEN 3
      WHEN v_total_contratos >= 15 THEN 2
      WHEN v_total_contratos >= 5 THEN 1
      ELSE 0
    END;

    INSERT INTO puzzle_magico (
      user_id,
      mes_referencia,
      pecas_desbloqueadas,
      total_pecas,
      percentagem_completa
    ) VALUES (
      NEW.user_id,
      DATE_TRUNC('month', NEW.data_registo)::date,
      v_pecas_desbloquear,
      20,
      ROUND((v_pecas_desbloquear::numeric / 20) * 100, 2)
    )
    ON CONFLICT (user_id, mes_referencia) 
    DO UPDATE SET
      pecas_desbloqueadas = v_pecas_desbloquear,
      percentagem_completa = ROUND((v_pecas_desbloquear::numeric / 20) * 100, 2),
      updated_at = NOW();
  END IF;

  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER trg_atualizar_puzzle
AFTER INSERT OR UPDATE ON registos_diarios
FOR EACH ROW
EXECUTE FUNCTION atualizar_puzzle_por_registo();