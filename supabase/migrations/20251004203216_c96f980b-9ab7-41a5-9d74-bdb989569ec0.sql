-- Drop e recriar função para executar regras de alerta manualmente
DROP FUNCTION IF EXISTS public.run_alert_rules();

CREATE OR REPLACE FUNCTION public.run_alert_rules()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_rule RECORD;
  v_result jsonb := '[]'::jsonb;
  v_created_count integer := 0;
  v_metric_value numeric;
BEGIN
  -- Iterar sobre todas as regras ativas
  FOR v_rule IN 
    SELECT * FROM alert_rules WHERE ativo = true
  LOOP
    -- Aqui você implementaria a lógica para calcular cada métrica
    -- Por enquanto, vou criar um placeholder que pode ser expandido
    
    -- Exemplo: verificar métrica "tarefas_vencidas_kam"
    IF v_rule.metrica = 'tarefas_vencidas_kam' THEN
      -- Verificar para cada KAM
      FOR v_metric_value IN
        SELECT COUNT(*)
        FROM alerts
        WHERE tipo = 'tarefa'
          AND estado = 'vencido'
          AND created_at >= now() - v_rule.periodo::interval
        GROUP BY assigned_user_id
        HAVING COUNT(*) > v_rule.valor
      LOOP
        -- Criar alerta se condição satisfeita
        INSERT INTO alerts (
          tipo, titulo, descricao, prioridade, nivel, 
          estado, origem_regra_id
        ) VALUES (
          'alerta',
          v_rule.nome,
          v_rule.descricao,
          v_rule.prioridade,
          v_rule.filtro_nivel,
          'pendente',
          v_rule.id
        );
        v_created_count := v_created_count + 1;
      END LOOP;
    END IF;
    
    -- Adicionar mais métricas conforme necessário
    
    v_result := v_result || jsonb_build_object(
      'rule_id', v_rule.id,
      'rule_name', v_rule.nome,
      'alerts_created', v_created_count
    );
  END LOOP;
  
  RETURN jsonb_build_object(
    'success', true,
    'total_alerts_created', v_created_count,
    'rules_processed', jsonb_array_length(v_result),
    'details', v_result
  );
END;
$function$;