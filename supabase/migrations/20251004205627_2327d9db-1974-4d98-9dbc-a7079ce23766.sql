-- Create function to count MGM leads registered in a month
CREATE OR REPLACE FUNCTION public.metr_leads_mgm_mes(p_comercial uuid, p_data date)
RETURNS int
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT count(*)::int
    FROM rede_mgm
    WHERE comercial_id = p_comercial
      AND date_trunc('month', created_at) = date_trunc('month', p_data)
  );
END;
$$;

-- Create function to calculate MGM conversion rate
CREATE OR REPLACE FUNCTION public.metr_taxa_conversao_mgm(p_comercial uuid, p_data date)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  total_leads int;
  total_contratos int;
BEGIN
  SELECT count(*) INTO total_leads
  FROM rede_mgm
  WHERE comercial_id = p_comercial
    AND date_trunc('month', created_at) = date_trunc('month', p_data);

  SELECT count(*) INTO total_contratos
  FROM contratos
  WHERE origem = 'mgm'
    AND comercial_id = p_comercial
    AND date_trunc('month', created_at) = date_trunc('month', p_data);

  IF total_leads = 0 THEN
    RETURN 0;
  ELSE
    RETURN round((total_contratos::numeric / total_leads) * 100, 2);
  END IF;
END;
$$;