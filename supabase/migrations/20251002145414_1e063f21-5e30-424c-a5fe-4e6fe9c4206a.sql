-- ============================================
-- 1) FUNÇÕES UTILITÁRIAS PARA DIAS ÚTEIS
-- ============================================

-- Verifica se um dia é útil (sem fins de semana)
CREATE OR REPLACE FUNCTION is_workday(d date)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT extract(isodow from d) NOT IN (6,7);
$$;

-- Conta dias úteis num intervalo
CREATE OR REPLACE FUNCTION workdays_in_range(inicio date, fim date)
RETURNS int
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT count(*)::int
  FROM generate_series(inicio, fim, interval '1 day') g(d)
  WHERE extract(isodow from g.d) NOT IN (6,7);
$$;

-- ============================================
-- 2) VIEW — PRODUÇÃO MENSAL
-- ============================================

CREATE OR REPLACE VIEW producao_mensal AS
SELECT 
  user_id,
  loja_nome,
  date_trunc('month', data_registo)::date AS mes,
  COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0)::int AS contratos_total,
  COALESCE(SUM(num_at), 0)::int AS at_total,
  COALESCE(SUM(origem_direto), 0)::int AS origem_direto,
  COALESCE(SUM(origem_mgm), 0)::int AS origem_mgm,
  COALESCE(SUM(origem_parceiro_social), 0)::int AS origem_social,
  COALESCE(SUM(origem_parceiro_contrato), 0)::int AS origem_contrato,
  CASE 
    WHEN COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0) < 63 THEN 'abaixo_meta'
    WHEN COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0) <= 102 THEN 'positivo'
    ELSE 'excelente'
  END AS classificacao
FROM registos_diarios
WHERE status = 'aprovado'
GROUP BY user_id, loja_nome, date_trunc('month', data_registo);

-- ============================================
-- 3) VIEW — RANKING MENSAL
-- ============================================

CREATE OR REPLACE VIEW ranking_mensal AS
WITH base AS (
  SELECT 
    user_id,
    loja_nome,
    date_trunc('month', data_registo)::date AS mes,
    COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0)::int AS contratos_total
  FROM registos_diarios
  WHERE status = 'aprovado'
  GROUP BY user_id, loja_nome, date_trunc('month', data_registo)
)
SELECT 
  b.*,
  rank() OVER (PARTITION BY b.loja_nome, b.mes ORDER BY b.contratos_total DESC, b.user_id) AS rank_loja,
  rank() OVER (PARTITION BY b.mes ORDER BY b.contratos_total DESC, b.user_id) AS rank_global,
  CASE 
    WHEN contratos_total < 63 THEN 'abaixo_meta'
    WHEN contratos_total <= 102 THEN 'positivo'
    ELSE 'excelente'
  END AS classificacao
FROM base b;

-- ============================================
-- 4) FUNÇÃO — PREVISÃO MENSAL
-- ============================================

CREATE OR REPLACE FUNCTION previsao_mensal(p_user uuid, refdate date DEFAULT current_date)
RETURNS TABLE (
  contratos_ate_hoje int,
  dias_uteis_passados int,
  dias_uteis_mes int,
  previsao_fim_mes numeric,
  classificacao text
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  mes_ini date;
  mes_fim date;
  uteis_total int;
  uteis_passados int;
  total int;
  previsao numeric;
BEGIN
  mes_ini := date_trunc('month', refdate)::date;
  mes_fim := (date_trunc('month', refdate) + interval '1 month - 1 day')::date;

  SELECT workdays_in_range(mes_ini, mes_fim) INTO uteis_total;
  SELECT workdays_in_range(mes_ini, refdate) INTO uteis_passados;

  SELECT COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0)::int
  INTO total
  FROM registos_diarios
  WHERE user_id = p_user
    AND status = 'aprovado'
    AND data_registo::date BETWEEN mes_ini AND refdate;

  IF uteis_passados > 0 THEN
    previsao := round((total::numeric / uteis_passados) * uteis_total, 1);
  ELSE
    previsao := 0;
  END IF;

  RETURN QUERY
  SELECT 
    total AS contratos_ate_hoje,
    uteis_passados AS dias_uteis_passados,
    uteis_total AS dias_uteis_mes,
    previsao AS previsao_fim_mes,
    CASE 
      WHEN previsao < 63 THEN 'abaixo_meta'
      WHEN previsao <= 102 THEN 'positivo'
      ELSE 'excelente'
    END AS classificacao;
END;
$$;

-- ============================================
-- 5) VIEW — PANORAMA ESTRATÉGICO
-- ============================================

CREATE OR REPLACE VIEW panorama_estrategico AS
WITH atual AS (
  SELECT 
    date_trunc('month', data_registo)::date AS mes,
    COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0)::int AS contratos_total
  FROM registos_diarios
  WHERE status = 'aprovado'
    AND date_trunc('month', data_registo) = date_trunc('month', current_date)
  GROUP BY date_trunc('month', data_registo)
),
anterior AS (
  SELECT 
    date_trunc('month', data_registo)::date AS mes,
    COALESCE(SUM(contratos_energia + contratos_gas + contratos_solares), 0)::int AS contratos_total
  FROM registos_diarios
  WHERE status = 'aprovado'
    AND date_trunc('month', data_registo) = date_trunc('month', current_date - interval '1 month')
  GROUP BY date_trunc('month', data_registo)
),
crescimento AS (
  SELECT 
    a.mes AS mes_atual, 
    a.contratos_total,
    COALESCE(b.contratos_total, 0) AS contratos_anterior,
    CASE 
      WHEN COALESCE(b.contratos_total, 0) = 0 THEN NULL
      ELSE round(((a.contratos_total::numeric - b.contratos_total::numeric) / b.contratos_total::numeric) * 100, 1)
    END AS crescimento_percent
  FROM atual a
  LEFT JOIN anterior b ON true
)
SELECT * FROM crescimento;

-- ============================================
-- 6) TRIGGER — ATUALIZAR PUZZLE MÁGICO
-- ============================================

CREATE OR REPLACE FUNCTION atualiza_puzzle_magico()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Atualizar gamification stats quando registo aprovado
  IF (NEW.status = 'aprovado') THEN
    -- Verificar se user_gamification_stats existe
    IF EXISTS (
      SELECT 1 FROM user_gamification_stats WHERE user_id = NEW.user_id
    ) THEN
      -- Calcular pontos baseados nos contratos
      UPDATE user_gamification_stats
      SET 
        total_points = total_points + (NEW.contratos_energia + NEW.contratos_gas + NEW.contratos_solares) * 10,
        activities_completed = activities_completed + 1,
        updated_at = now()
      WHERE user_id = NEW.user_id;
    ELSE
      -- Criar novo registo se não existe
      INSERT INTO user_gamification_stats (user_id, total_points, activities_completed)
      VALUES (NEW.user_id, (NEW.contratos_energia + NEW.contratos_gas + NEW.contratos_solares) * 10, 1)
      ON CONFLICT (user_id) DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_atualiza_puzzle ON registos_diarios;
CREATE TRIGGER trg_atualiza_puzzle
AFTER UPDATE OF status ON registos_diarios
FOR EACH ROW
WHEN (NEW.status = 'aprovado' AND OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION atualiza_puzzle_magico();