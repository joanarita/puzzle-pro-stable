-- Função para calcular comissão por degraus cumulativos (Comercial - mínimo 55)
CREATE OR REPLACE FUNCTION calc_comercial_commission_cumulative(p_num_contracts INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  tier1_count INTEGER;
  tier2_count INTEGER;
  tier3_count INTEGER;
  tier4_count INTEGER;
  tier5_count INTEGER;
  tier1_value NUMERIC;
  tier2_value NUMERIC;
  tier3_value NUMERIC;
  tier4_value NUMERIC;
  tier5_value NUMERIC;
  total NUMERIC;
BEGIN
  -- Se abaixo do mínimo, retorna 0
  IF p_num_contracts < 55 THEN
    RETURN 0;
  END IF;

  -- Calcular por faixas cumulativas
  tier1_count := LEAST(p_num_contracts, 64);
  tier1_value := tier1_count * 1;

  tier2_count := GREATEST(0, LEAST(p_num_contracts, 84) - 64);
  tier2_value := tier2_count * 5;

  tier3_count := GREATEST(0, LEAST(p_num_contracts, 104) - 84);
  tier3_value := tier3_count * 7.5;

  tier4_count := GREATEST(0, LEAST(p_num_contracts, 154) - 104);
  tier4_value := tier4_count * 10;

  tier5_count := GREATEST(0, p_num_contracts - 154);
  tier5_value := tier5_count * 15;

  total := tier1_value + tier2_value + tier3_value + tier4_value + tier5_value;

  RETURN total;
END;
$$;

-- Função para calcular comissão por degraus cumulativos (KAM - mínimo 50)
CREATE OR REPLACE FUNCTION calc_kam_commission_cumulative(p_num_contracts INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  tier1_count INTEGER;
  tier2_count INTEGER;
  tier3_count INTEGER;
  tier4_count INTEGER;
  tier5_count INTEGER;
  tier1_value NUMERIC;
  tier2_value NUMERIC;
  tier3_value NUMERIC;
  tier4_value NUMERIC;
  tier5_value NUMERIC;
  total NUMERIC;
BEGIN
  -- Se abaixo do mínimo, retorna 0
  IF p_num_contracts < 50 THEN
    RETURN 0;
  END IF;

  -- Calcular por faixas cumulativas (mesmas faixas, mas mínimo 50)
  tier1_count := LEAST(p_num_contracts, 64);
  tier1_value := tier1_count * 1;

  tier2_count := GREATEST(0, LEAST(p_num_contracts, 84) - 64);
  tier2_value := tier2_count * 5;

  tier3_count := GREATEST(0, LEAST(p_num_contracts, 104) - 84);
  tier3_value := tier3_count * 7.5;

  tier4_count := GREATEST(0, LEAST(p_num_contracts, 154) - 104);
  tier4_value := tier4_count * 10;

  tier5_count := GREATEST(0, p_num_contracts - 154);
  tier5_value := tier5_count * 15;

  total := tier1_value + tier2_value + tier3_value + tier4_value + tier5_value;

  RETURN total;
END;
$$;