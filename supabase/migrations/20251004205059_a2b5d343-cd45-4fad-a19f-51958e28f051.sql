-- Create function to count B2C contracts by store and month
CREATE OR REPLACE FUNCTION public.metr_contratos_b2c_mes(p_loja uuid, p_data date)
RETURNS int
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT count(*)::int
    FROM contratos
    WHERE loja_id = p_loja
      AND tipo = 'B2C'
      AND date_trunc('month', created_at) = date_trunc('month', p_data)
  );
END;
$$;

-- Create function to calculate B2C goal achievement percentage
CREATE OR REPLACE FUNCTION public.metr_producao_b2c_percent_meta(p_loja uuid, p_data date)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  total_contratos int;
  meta_loja int;
BEGIN
  SELECT count(*) INTO total_contratos
  FROM contratos
  WHERE loja_id = p_loja
    AND tipo = 'B2C'
    AND date_trunc('month', created_at) = date_trunc('month', p_data);

  SELECT meta_b2c INTO meta_loja 
  FROM metas_lojas 
  WHERE loja_id = p_loja;

  IF meta_loja IS NULL OR meta_loja = 0 THEN
    RETURN 0;
  ELSE
    RETURN round((total_contratos::numeric / meta_loja) * 100, 2);
  END IF;
END;
$$;