-- ============================================================
-- PUZZLE MÁGICO COMERCIAL - COMISSÕES + PARTILHA + CAMPANHAS
-- ============================================================

-- 1. Tabela de patamares de comissão (Comercial B2C)
CREATE TABLE IF NOT EXISTS commission_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tier_name text NOT NULL,
  min_contracts integer NOT NULL,
  max_contracts integer,
  rate_eur numeric NOT NULL,
  retroactive boolean DEFAULT true,
  segment text DEFAULT 'b2c',
  created_at timestamptz DEFAULT now()
);

-- Inserir patamares para Comercial B2C
INSERT INTO commission_tiers (tier_name, min_contracts, max_contracts, rate_eur, retroactive, segment) VALUES
('Patamar 1', 55, 64, 1.00, true, 'b2c'),
('Patamar 2', 65, 84, 5.00, true, 'b2c'),
('Patamar 3', 85, 104, 7.50, true, 'b2c'),
('Patamar 4', 105, 154, 10.00, true, 'b2c'),
('Patamar 5', 155, NULL, 15.00, true, 'b2c');

-- 2. Tabela de configuração do modelo de partilha
CREATE TABLE IF NOT EXISTS share_model_settings (
  id boolean PRIMARY KEY DEFAULT true,
  start_threshold integer DEFAULT 64,
  rate1_eur numeric DEFAULT 40.00,
  cap1_max integer DEFAULT 103,
  rate2_eur numeric DEFAULT 50.00,
  base_percent numeric DEFAULT 25.00,
  max_percent numeric DEFAULT 35.00,
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT single_row CHECK (id = true)
);

INSERT INTO share_model_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

-- 3. Tabela de resultados de comissão mensais
CREATE TABLE IF NOT EXISTS commission_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  year integer NOT NULL,
  month integer NOT NULL,
  segment text DEFAULT 'b2c',
  num_contracts integer DEFAULT 0,
  tier_name text,
  commission_eur numeric DEFAULT 0,
  share_margin_eur numeric DEFAULT 0,
  share_percent numeric,
  total_payout_eur numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, year, month, segment)
);

-- 4. Atualizar tabela de campanhas para incluir progresso atual
ALTER TABLE campaigns 
ADD COLUMN IF NOT EXISTS current_progress integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS status text DEFAULT 'ativa' CHECK (status IN ('ativa', 'concluida', 'cancelada'));

-- 5. Função para calcular comissão retroativa (Comercial)
CREATE OR REPLACE FUNCTION calc_comercial_commission(p_num_contracts integer)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  v_total numeric := 0;
  v_tier record;
BEGIN
  -- Se abaixo do threshold mínimo (55), retornar 0
  IF p_num_contracts < 55 THEN
    RETURN 0;
  END IF;

  -- Calcular retroativamente baseado nos patamares
  -- 55-64: 1€/contrato (para TODOS os contratos desde o 1º)
  IF p_num_contracts >= 55 AND p_num_contracts <= 64 THEN
    RETURN p_num_contracts * 1.00;
  END IF;

  -- 65-84: 5€/contrato (retroativo)
  IF p_num_contracts >= 65 AND p_num_contracts <= 84 THEN
    RETURN p_num_contracts * 5.00;
  END IF;

  -- 85-104: 7.5€/contrato (retroativo)
  IF p_num_contracts >= 85 AND p_num_contracts <= 104 THEN
    RETURN p_num_contracts * 7.50;
  END IF;

  -- 105-154: 10€/contrato (retroativo)
  IF p_num_contracts >= 105 AND p_num_contracts <= 154 THEN
    RETURN p_num_contracts * 10.00;
  END IF;

  -- ≥155: 15€/contrato (retroativo)
  IF p_num_contracts >= 155 THEN
    RETURN p_num_contracts * 15.00;
  END IF;

  RETURN v_total;
END;
$$;

-- 6. Função para calcular partilha de margem (Comercial)
CREATE OR REPLACE FUNCTION calc_comercial_share(p_user_id uuid, p_year integer, p_month integer)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  v_num_contracts integer;
  v_extra_contracts integer;
  v_margin numeric := 0;
  v_settings record;
BEGIN
  -- Contar contratos do mês
  SELECT COUNT(*) INTO v_num_contracts
  FROM contratos
  WHERE comercial_id = p_user_id
    AND origem = 'b2c'
    AND EXTRACT(YEAR FROM created_at) = p_year
    AND EXTRACT(MONTH FROM created_at) = p_month;

  -- Buscar configurações
  SELECT * INTO v_settings FROM share_model_settings WHERE id = true;

  -- Se abaixo do threshold (64), sem partilha
  IF v_num_contracts <= v_settings.start_threshold THEN
    RETURN 0;
  END IF;

  v_extra_contracts := v_num_contracts - v_settings.start_threshold;

  -- 64-103: 40€/contrato
  IF v_num_contracts <= v_settings.cap1_max THEN
    v_margin := v_extra_contracts * v_settings.rate1_eur;
  ELSE
    -- Acima de 103: (103-64)×40 + (resto)×50
    v_margin := (v_settings.cap1_max - v_settings.start_threshold) * v_settings.rate1_eur;
    v_margin := v_margin + (v_num_contracts - v_settings.cap1_max) * v_settings.rate2_eur;
  END IF;

  RETURN v_margin;
END;
$$;

-- 7. Função para calcular payout total com percentagem de partilha
CREATE OR REPLACE FUNCTION calc_comercial_share_payout(p_user_id uuid, p_year integer, p_month integer)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  v_share_margin numeric;
  v_percent numeric;
  v_settings record;
BEGIN
  -- Calcular margem de partilha
  v_share_margin := calc_comercial_share(p_user_id, p_year, p_month);

  IF v_share_margin = 0 THEN
    RETURN 0;
  END IF;

  -- Buscar percentagem (verificar overrides, senão usar base)
  SELECT base_percent INTO v_percent
  FROM share_model_settings WHERE id = true;

  -- TODO: Check share_percent_overrides if exists for this user/month

  RETURN v_share_margin * (v_percent / 100.0);
END;
$$;

-- 8. Função agregada para salvar resultado mensal
CREATE OR REPLACE FUNCTION save_monthly_commission_result(
  p_user_id uuid,
  p_year integer,
  p_month integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_num_contracts integer;
  v_commission numeric;
  v_share_margin numeric;
  v_share_percent numeric;
  v_share_payout numeric;
  v_total numeric;
  v_tier_name text;
  v_result_id uuid;
BEGIN
  -- Contar contratos do mês
  SELECT COUNT(*) INTO v_num_contracts
  FROM contratos
  WHERE comercial_id = p_user_id
    AND origem = 'b2c'
    AND EXTRACT(YEAR FROM created_at) = p_year
    AND EXTRACT(MONTH FROM created_at) = p_month;

  -- Calcular comissão
  v_commission := calc_comercial_commission(v_num_contracts);

  -- Calcular partilha
  v_share_margin := calc_comercial_share(p_user_id, p_year, p_month);
  v_share_payout := calc_comercial_share_payout(p_user_id, p_year, p_month);

  -- Determinar tier
  SELECT tier_name INTO v_tier_name
  FROM commission_tiers
  WHERE segment = 'b2c'
    AND v_num_contracts >= min_contracts
    AND (max_contracts IS NULL OR v_num_contracts <= max_contracts)
  ORDER BY min_contracts DESC
  LIMIT 1;

  -- Buscar percentagem aplicada
  SELECT base_percent INTO v_share_percent
  FROM share_model_settings WHERE id = true;

  v_total := v_commission + COALESCE(v_share_payout, 0);

  -- Inserir ou atualizar resultado
  INSERT INTO commission_results (
    user_id, year, month, segment, num_contracts,
    tier_name, commission_eur, share_margin_eur,
    share_percent, total_payout_eur
  ) VALUES (
    p_user_id, p_year, p_month, 'b2c', v_num_contracts,
    v_tier_name, v_commission, v_share_margin,
    v_share_percent, v_total
  )
  ON CONFLICT (user_id, year, month, segment)
  DO UPDATE SET
    num_contracts = EXCLUDED.num_contracts,
    tier_name = EXCLUDED.tier_name,
    commission_eur = EXCLUDED.commission_eur,
    share_margin_eur = EXCLUDED.share_margin_eur,
    share_percent = EXCLUDED.share_percent,
    total_payout_eur = EXCLUDED.total_payout_eur,
    updated_at = now()
  RETURNING id INTO v_result_id;

  RETURN v_result_id;
END;
$$;

-- 9. RLS Policies
ALTER TABLE commission_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE share_model_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can read commission tiers"
  ON commission_tiers FOR SELECT TO authenticated USING (true);

CREATE POLICY "Direction can manage commission tiers"
  ON commission_tiers FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao'));

CREATE POLICY "Everyone can read share settings"
  ON share_model_settings FOR SELECT TO authenticated USING (true);

CREATE POLICY "Direction can manage share settings"
  ON share_model_settings FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao'));

CREATE POLICY "Users can view own commission results"
  ON commission_results FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ));

CREATE POLICY "Users can insert own commission results"
  ON commission_results FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- 10. Triggers para updated_at
CREATE TRIGGER update_share_model_settings_updated_at
  BEFORE UPDATE ON share_model_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_commission_results_updated_at
  BEFORE UPDATE ON commission_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 11. Atualizar puzzle_pieces para suportar 20 peças (4x5 grid)
COMMENT ON TABLE puzzle_pieces IS 'Grid 4x5 = 20 peças totais para Comercial';

-- 12. Habilitar real-time para commission_results
ALTER PUBLICATION supabase_realtime ADD TABLE commission_results;