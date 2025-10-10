-- Create function to get aggregated alerts for coordination view
CREATE OR REPLACE FUNCTION public.alertas_gerados_lista_agregada_loja(p_loja uuid)
RETURNS TABLE(
  titulo text,
  prioridade text,
  total bigint,
  exemplo text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ag.titulo,
    ag.prioridade,
    COUNT(*) as total,
    MIN(ag.mensagem) as exemplo
  FROM alertas_gerados ag
  WHERE (ag.loja_id = p_loja OR p_loja IS NULL)
    AND ag.estado = 'ativo'
    AND ag.nivel_visibilidade IN ('coordenacao', 'comercial', 'kam')
  GROUP BY ag.titulo, ag.prioridade
  ORDER BY 
    CASE ag.prioridade
      WHEN 'critica' THEN 1
      WHEN 'alta' THEN 2
      WHEN 'media' THEN 3
      WHEN 'baixa' THEN 4
      ELSE 5
    END,
    COUNT(*) DESC;
END;
$$;

-- Create function to get detailed alerts by title
CREATE OR REPLACE FUNCTION public.alertas_gerados_detalhes_por_titulo(p_titulo text, p_loja uuid)
RETURNS SETOF alertas_gerados
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT ag.*
  FROM alertas_gerados ag
  WHERE ag.titulo = p_titulo
    AND (ag.loja_id = p_loja OR p_loja IS NULL)
    AND ag.estado = 'ativo'
  ORDER BY ag.criado_em DESC;
END;
$$;

-- Create function to mark alerts as resolved by title
CREATE OR REPLACE FUNCTION public.alertas_gerados_resolver_por_titulo(p_titulo text, p_loja uuid, p_resolvido_por uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  affected_count integer;
BEGIN
  UPDATE alertas_gerados
  SET 
    estado = 'resolvido',
    resolvido_em = now(),
    resolvido_por = p_resolvido_por
  WHERE titulo = p_titulo
    AND (loja_id = p_loja OR p_loja IS NULL)
    AND estado = 'ativo';
  
  GET DIAGNOSTICS affected_count = ROW_COUNT;
  
  RETURN affected_count;
END;
$$;

-- Create function to get coordination summary
CREATE OR REPLACE FUNCTION public.alertas_gerados_resumo_coordenacao(p_loja uuid)
RETURNS TABLE(
  alertas_equipa bigint,
  tarefas_vencidas bigint,
  colaboradores_alerta bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) FILTER (WHERE estado = 'ativo') as alertas_equipa,
    COUNT(*) FILTER (WHERE tipo = 'tarefa' AND estado = 'ativo' AND criado_em < (now() - interval '72 hours')) as tarefas_vencidas,
    COUNT(DISTINCT utilizador_destino) FILTER (WHERE estado = 'ativo' AND prioridade IN ('alta', 'critica')) as colaboradores_alerta
  FROM alertas_gerados
  WHERE (loja_id = p_loja OR p_loja IS NULL)
    AND nivel_visibilidade IN ('coordenacao', 'comercial', 'kam');
END;
$$;