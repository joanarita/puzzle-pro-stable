-- Create function to get user alert summary from alertas_gerados
CREATE OR REPLACE FUNCTION public.alertas_gerados_resumo_user(p_user uuid)
RETURNS TABLE(pendentes bigint, vencidas bigint, a_vencer bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) FILTER (WHERE tipo = 'tarefa' AND estado = 'ativo') as pendentes,
    COUNT(*) FILTER (WHERE tipo = 'tarefa' AND estado = 'ativo' AND criado_em < (now() - interval '72 hours')) as vencidas,
    COUNT(*) FILTER (WHERE tipo = 'tarefa' AND estado = 'ativo' AND criado_em >= (now() - interval '72 hours')) as a_vencer
  FROM alertas_gerados
  WHERE utilizador_destino = p_user;
END;
$$;

-- Create function to get user alerts list from alertas_gerados
CREATE OR REPLACE FUNCTION public.alertas_gerados_lista_user(p_user uuid, p_tipo text DEFAULT NULL)
RETURNS SETOF alertas_gerados
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT ag.*
  FROM alertas_gerados ag
  WHERE ag.utilizador_destino = p_user
    AND ag.estado = 'ativo'
    AND (p_tipo IS NULL OR ag.tipo = p_tipo)
  ORDER BY ag.criado_em DESC;
END;
$$;

-- Create function to count active alerts for bell notification
CREATE OR REPLACE FUNCTION public.alertas_gerados_count_ativos(p_user uuid)
RETURNS bigint
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM alertas_gerados
    WHERE utilizador_destino = p_user
      AND estado = 'ativo'
      AND tipo IN ('tarefa', 'notificacao')
  );
END;
$$;