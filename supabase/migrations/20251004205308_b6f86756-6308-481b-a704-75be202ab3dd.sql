-- Create function to calculate B2B consumption in kWh
CREATE OR REPLACE FUNCTION public.metr_consumo_b2b_kwh(p_kam uuid, p_data date)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT coalesce(sum(cma_kwh), 0)
    FROM b2b_contratos
    WHERE id_kam = p_kam
      AND estado = 'ganho'
      AND date_trunc('month', created_at) = date_trunc('month', p_data)
  );
END;
$$;

-- Create function to count B2B meetings scheduled by KAM
CREATE OR REPLACE FUNCTION public.metr_reunioes_b2b_mes(p_kam uuid, p_data date)
RETURNS int
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT count(*)::int
    FROM b2b_activities
    WHERE assigned_to = p_kam
      AND activity_type = 'reuniao'
      AND date_trunc('month', created_at) = date_trunc('month', p_data)
  );
END;
$$;