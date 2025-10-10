-- Drop e recriar função para resumo de alertas por loja (coordenação)
DROP FUNCTION IF EXISTS public.alerts_resumo_loja(uuid);

CREATE OR REPLACE FUNCTION public.alerts_resumo_loja(p_loja uuid)
RETURNS TABLE(
  alertas_equipa integer,
  tarefas_vencidas integer,
  colaboradores_alerta integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(COUNT(*) FILTER (WHERE tipo = 'alerta' AND estado IN ('pendente','em_progresso')), 0)::int as alertas_equipa,
    COALESCE(COUNT(*) FILTER (WHERE tipo = 'tarefa' AND estado = 'vencido'), 0)::int as tarefas_vencidas,
    COALESCE(COUNT(DISTINCT assigned_user_id) FILTER (WHERE estado IN ('pendente','vencido')), 0)::int as colaboradores_alerta
  FROM alerts
  WHERE (loja_id = p_loja OR p_loja IS NULL)
    AND nivel IN ('comercial', 'coordenacao');
END;
$function$;