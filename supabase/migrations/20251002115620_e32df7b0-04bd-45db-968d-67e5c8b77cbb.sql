-- Criar função para calcular rankings automáticos
CREATE OR REPLACE FUNCTION calcular_rankings_comerciais()
RETURNS TABLE(
  user_id uuid,
  nome text,
  loja_nome text,
  total_contratos integer,
  contratos_energia integer,
  contratos_gas integer,
  contratos_at integer,
  contratos_solares integer,
  total_modulos integer,
  pessoas_atendidas integer,
  ranking_loja integer,
  ranking_global integer,
  percentagem_objetivo numeric
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH contratos_mes AS (
    SELECT 
      rd.user_id,
      p.nome,
      s.nome as loja_nome,
      p.loja_id,
      SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares) as total,
      SUM(rd.contratos_energia) as energia,
      SUM(rd.contratos_gas) as gas,
      SUM(rd.num_at) as at,
      SUM(rd.contratos_solares) as solares,
      SUM(rd.num_modulos_solares) as modulos,
      SUM(rd.pessoas_atendidas) as pessoas
    FROM registos_diarios rd
    JOIN profiles p ON p.user_id = rd.user_id
    LEFT JOIN stores s ON s.id = p.loja_id
    WHERE rd.status IN ('aprovado', 'pendente')
      AND DATE_TRUNC('month', rd.data_registo) = DATE_TRUNC('month', CURRENT_DATE)
    GROUP BY rd.user_id, p.nome, s.nome, p.loja_id
  ),
  ranking_por_loja AS (
    SELECT 
      user_id,
      ROW_NUMBER() OVER (PARTITION BY loja_id ORDER BY total DESC) as rank_loja
    FROM contratos_mes
  ),
  ranking_global AS (
    SELECT 
      user_id,
      ROW_NUMBER() OVER (ORDER BY total DESC) as rank_global
    FROM contratos_mes
  )
  SELECT 
    cm.user_id,
    cm.nome,
    cm.loja_nome,
    cm.total::integer,
    cm.energia::integer,
    cm.gas::integer,
    cm.at::integer,
    cm.solares::integer,
    cm.modulos::integer,
    cm.pessoas::integer,
    rl.rank_loja::integer,
    rg.rank_global::integer,
    ROUND((cm.total::numeric / NULLIF((SELECT AVG(total) FROM contratos_mes), 0)) * 100, 2) as percentagem
  FROM contratos_mes cm
  LEFT JOIN ranking_por_loja rl ON cm.user_id = rl.user_id
  LEFT JOIN ranking_global rg ON cm.user_id = rg.user_id
  ORDER BY cm.total DESC;
END;
$$;

-- Criar função para previsão mensal baseada em dias úteis
CREATE OR REPLACE FUNCTION prever_producao_mensal(p_user_id uuid DEFAULT NULL)
RETURNS TABLE(
  user_id uuid,
  nome text,
  contratos_realizados integer,
  media_diaria numeric,
  dias_uteis_restantes integer,
  previsao_fim_mes integer,
  percentagem_objetivo numeric
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dias_uteis_mes integer;
  dias_decorridos integer;
  dias_restantes integer;
BEGIN
  -- Calcular dias úteis do mês (segunda a sexta, excluindo feriados nacionais básicos)
  SELECT COUNT(*)::integer INTO dias_uteis_mes
  FROM generate_series(
    DATE_TRUNC('month', CURRENT_DATE)::date,
    (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::date,
    '1 day'::interval
  ) AS dia
  WHERE EXTRACT(DOW FROM dia) BETWEEN 1 AND 5;

  -- Calcular dias úteis decorridos
  SELECT COUNT(*)::integer INTO dias_decorridos
  FROM generate_series(
    DATE_TRUNC('month', CURRENT_DATE)::date,
    CURRENT_DATE,
    '1 day'::interval
  ) AS dia
  WHERE EXTRACT(DOW FROM dia) BETWEEN 1 AND 5;

  dias_restantes := dias_uteis_mes - dias_decorridos;

  RETURN QUERY
  WITH contratos_mes AS (
    SELECT 
      rd.user_id,
      p.nome,
      SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares)::integer as realizados,
      ROUND(SUM(rd.contratos_energia + rd.contratos_gas + rd.contratos_solares)::numeric / NULLIF(dias_decorridos, 0), 2) as media
    FROM registos_diarios rd
    JOIN profiles p ON p.user_id = rd.user_id
    WHERE rd.status IN ('aprovado', 'pendente')
      AND DATE_TRUNC('month', rd.data_registo) = DATE_TRUNC('month', CURRENT_DATE)
      AND (p_user_id IS NULL OR rd.user_id = p_user_id)
    GROUP BY rd.user_id, p.nome
  )
  SELECT 
    cm.user_id,
    cm.nome,
    cm.realizados,
    cm.media,
    dias_restantes,
    (cm.realizados + (cm.media * dias_restantes))::integer as previsao,
    ROUND(((cm.realizados + (cm.media * dias_restantes)) / NULLIF((SELECT AVG(realizados + (media * dias_restantes)) FROM contratos_mes), 0)) * 100, 2) as perc_objetivo
  FROM contratos_mes cm
  ORDER BY previsao DESC;
END;
$$;

-- Criar função para alimentar Puzzle Mágico automaticamente
CREATE OR REPLACE FUNCTION atualizar_puzzle_por_registo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  mes_key text;
  total_contratos integer;
  pecas_a_desbloquear integer;
BEGIN
  -- Só processar se o registo foi aprovado
  IF NEW.status = 'aprovado' AND (OLD.status IS NULL OR OLD.status != 'aprovado') THEN
    mes_key := TO_CHAR(NEW.data_registo, 'YYYY-MM');
    
    -- Calcular total de contratos do utilizador no mês
    SELECT SUM(contratos_energia + contratos_gas + contratos_solares)
    INTO total_contratos
    FROM registos_diarios
    WHERE user_id = NEW.user_id
      AND status = 'aprovado'
      AND TO_CHAR(data_registo, 'YYYY-MM') = mes_key;
    
    -- Determinar quantas peças desbloquear (1 peça a cada 5 contratos)
    pecas_a_desbloquear := FLOOR(total_contratos / 5.0);
    
    -- Inserir/atualizar peças do puzzle
    FOR i IN 1..LEAST(pecas_a_desbloquear, 20) LOOP
      INSERT INTO puzzle_pieces (
        user_id,
        month_key,
        piece_number,
        source_type,
        source_id,
        unlocked_at
      ) VALUES (
        NEW.user_id,
        mes_key,
        i,
        'registo_diario',
        NEW.id,
        NOW()
      )
      ON CONFLICT (user_id, month_key, piece_number) DO NOTHING;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger para atualizar puzzle automaticamente
DROP TRIGGER IF EXISTS trg_atualizar_puzzle ON registos_diarios;
CREATE TRIGGER trg_atualizar_puzzle
  AFTER INSERT OR UPDATE ON registos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_puzzle_por_registo();

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_registos_user_mes ON registos_diarios(user_id, data_registo);
CREATE INDEX IF NOT EXISTS idx_registos_status ON registos_diarios(status);
CREATE INDEX IF NOT EXISTS idx_registos_loja ON registos_diarios(loja_nome);