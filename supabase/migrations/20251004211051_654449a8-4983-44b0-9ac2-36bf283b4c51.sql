-- Create visual audit function to detect UI/data issues
CREATE OR REPLACE FUNCTION public.auditoria_visual_check()
RETURNS TABLE(problema text, total bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 'Alertas sem título'::text, COUNT(*)::bigint 
  FROM alertas_gerados 
  WHERE titulo IS NULL OR trim(titulo) = ''
  
  UNION ALL
  
  SELECT 'Tarefas vencidas sem prazo'::text, COUNT(*)::bigint 
  FROM alertas_gerados 
  WHERE tipo = 'tarefa' 
    AND estado = 'ativo' 
    AND criado_em < (now() - interval '72 hours')
  
  UNION ALL
  
  SELECT 'Notificações não lidas >30 dias'::text, COUNT(*)::bigint 
  FROM alertas_gerados 
  WHERE tipo = 'notificacao' 
    AND estado = 'ativo' 
    AND criado_em < (now() - interval '30 days')
  
  UNION ALL
  
  SELECT 'Alertas sem mensagem'::text, COUNT(*)::bigint 
  FROM alertas_gerados 
  WHERE mensagem IS NULL OR trim(mensagem) = ''
  
  UNION ALL
  
  SELECT 'Alertas órfãos (utilizador inexistente)'::text, COUNT(*)::bigint 
  FROM alertas_gerados ag
  WHERE ag.utilizador_destino IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM profiles p WHERE p.user_id = ag.utilizador_destino
    );
END;
$$;