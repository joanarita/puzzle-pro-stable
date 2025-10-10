-- Create function to count overdue tasks by user
CREATE OR REPLACE FUNCTION public.metr_tarefas_vencidas(p_user uuid)
RETURNS int
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT count(*)::int
    FROM alerts
    WHERE assigned_user_id = p_user
      AND tipo = 'tarefa'
      AND estado = 'vencido'
  );
END;
$$;

-- Create function to count active alerts by store
CREATE OR REPLACE FUNCTION public.metr_alertas_ativos_loja(p_loja uuid)
RETURNS int
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT count(*)::int
    FROM alerts
    WHERE loja_id = p_loja
      AND estado IN ('pendente', 'em_progresso', 'vencido')
  );
END;
$$;