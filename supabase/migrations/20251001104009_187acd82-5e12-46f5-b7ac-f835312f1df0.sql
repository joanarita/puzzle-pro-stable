-- Criar funcoes para calculos do Puzzle Magico

CREATE OR REPLACE FUNCTION calc_commission_tiered(p_contracts INT, p_min_gate INT DEFAULT 55) 
RETURNS NUMERIC 
LANGUAGE plpgsql 
STABLE
SET search_path = public
AS $$
DECLARE v_total NUMERIC := 0; v_tier RECORD; v_tier_contracts INT;
BEGIN 
  IF p_contracts < p_min_gate THEN RETURN 0; END IF;
  FOR v_tier IN SELECT min_contracts, max_contracts, rate_eur FROM commission_settings WHERE active = true ORDER BY min_contracts LOOP
    IF p_contracts >= v_tier.min_contracts THEN
      v_tier_contracts := LEAST(p_contracts, COALESCE(v_tier.max_contracts, p_contracts)) - v_tier.min_contracts + 1;
      v_total := v_total + (v_tier_contracts * v_tier.rate_eur);
    END IF;
  END LOOP; 
  RETURN v_total;
END; $$;

CREATE OR REPLACE FUNCTION calc_share_margin(p_contracts INT) 
RETURNS NUMERIC 
LANGUAGE plpgsql 
STABLE
SET search_path = public
AS $$
DECLARE v_settings RECORD; v_margin NUMERIC := 0;
BEGIN 
  SELECT * INTO v_settings FROM share_settings WHERE id = true;
  IF p_contracts < v_settings.margin_threshold_1 THEN RETURN 0;
  ELSIF p_contracts <= v_settings.margin_threshold_2 THEN
    v_margin := (p_contracts - v_settings.margin_threshold_1 + 1) * v_settings.margin_rate_1_eur;
  ELSE 
    v_margin := ((v_settings.margin_threshold_2 - v_settings.margin_threshold_1 + 1) * v_settings.margin_rate_1_eur) + ((p_contracts - v_settings.margin_threshold_2) * v_settings.margin_rate_2_eur);
  END IF; 
  RETURN v_margin;
END; $$;

CREATE OR REPLACE FUNCTION calc_share_payout(p_contracts INT, p_user_id UUID) 
RETURNS NUMERIC 
LANGUAGE plpgsql 
STABLE
SET search_path = public
AS $$
DECLARE v_margin NUMERIC; v_percent NUMERIC;
BEGIN 
  v_margin := calc_share_margin(p_contracts); 
  v_percent := effective_share_percent(p_user_id);
  RETURN v_margin * (v_percent / 100.0);
END; $$;

CREATE OR REPLACE FUNCTION effective_share_percent(p_user_id UUID) 
RETURNS NUMERIC 
LANGUAGE plpgsql 
STABLE
SET search_path = public
AS $$
DECLARE v_base NUMERIC; v_extra NUMERIC := 0;
BEGIN 
  SELECT base_percent INTO v_base FROM share_settings WHERE id = true;
  SELECT extra_percent INTO v_extra FROM user_share_status WHERE user_id = p_user_id AND unlocked = true;
  RETURN v_base + COALESCE(v_extra, 0);
END; $$;

CREATE OR REPLACE FUNCTION share_potential_35(p_contracts INT) 
RETURNS NUMERIC 
LANGUAGE plpgsql 
STABLE
SET search_path = public
AS $$
DECLARE v_margin NUMERIC;
BEGIN 
  v_margin := calc_share_margin(p_contracts); 
  RETURN v_margin * 0.35;
END; $$;

-- Views
CREATE OR REPLACE VIEW v_user_monthly_contracts AS
SELECT user_id, DATE_TRUNC('month', happened_at) AS month, COUNT(*)::INT AS total_contracts,
  COUNT(*) FILTER (WHERE segment = 'b2c')::INT AS b2c_contracts, 
  COUNT(*) FILTER (WHERE segment = 'b2b')::INT AS b2b_contracts
FROM contracts_log 
WHERE is_test = false 
GROUP BY user_id, DATE_TRUNC('month', happened_at);

CREATE OR REPLACE VIEW v_user_monthly_comp AS
SELECT c.user_id, c.month, c.total_contracts, p.role,
  calc_commission_tiered(c.total_contracts, CASE WHEN p.role = 'kam' THEN 50 ELSE 55 END) AS commission_eur,
  calc_share_margin(c.total_contracts) AS share_margin_eur, 
  effective_share_percent(c.user_id) AS share_percent,
  calc_share_payout(c.total_contracts, c.user_id) AS share_payout_eur, 
  share_potential_35(c.total_contracts) AS share_potential_35_eur
FROM v_user_monthly_contracts c 
LEFT JOIN profiles p ON p.user_id = c.user_id;