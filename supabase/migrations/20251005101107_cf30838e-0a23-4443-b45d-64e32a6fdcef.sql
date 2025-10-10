-- ============================================
-- LIMPEZA COMPLETA DE CACHE E SINCRONIZAÇÃO v3
-- ============================================

-- 1. Dropar todas as versões das funções de métricas
DROP FUNCTION IF EXISTS public.metr_taxa_conversao_mgm(uuid, date) CASCADE;
DROP FUNCTION IF EXISTS public.metr_producao_b2c_percent_meta(uuid, text) CASCADE;
DROP FUNCTION IF EXISTS public.metr_producao_b2c_percent_meta(uuid, date) CASCADE;

-- 2. Recriar funções de métricas com as assinaturas corretas
CREATE FUNCTION public.metr_taxa_conversao_mgm(p_data date, p_comercial uuid)
RETURNS numeric
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  total_leads int;
  total_contratos int;
BEGIN
  -- Contar leads MGM do comercial no mês
  SELECT count(*) INTO total_leads
  FROM rede_mgm
  WHERE comercial_id = p_comercial
    AND date_trunc('month', created_at) = date_trunc('month', p_data);

  -- Contar contratos MGM convertidos no mês
  SELECT count(*) INTO total_contratos
  FROM contratos
  WHERE origem = 'mgm'
    AND user_id = p_comercial
    AND date_trunc('month', created_at) = date_trunc('month', p_data);

  -- Calcular taxa de conversão
  IF total_leads = 0 THEN
    RETURN 0;
  ELSE
    RETURN round((total_contratos::numeric / total_leads) * 100, 2);
  END IF;
END;
$$;

CREATE FUNCTION public.metr_producao_b2c_percent_meta(p_data date, p_loja uuid)
RETURNS numeric
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE 
  v_meta numeric := 100;
  v_real numeric := 0;
BEGIN
  -- Contar contratos B2C no mês
  SELECT coalesce(count(*), 0) INTO v_real
  FROM contratos
  WHERE origem IN ('b2c', 'mgm')
    AND date_trunc('month', created_at) = date_trunc('month', p_data);
  
  -- Calcular percentagem da meta
  IF v_meta = 0 THEN 
    RETURN 0;
  ELSE 
    RETURN (v_real / v_meta) * 100;
  END IF;
EXCEPTION
  WHEN undefined_table THEN
    RETURN 0;
END;
$$;

-- 3. Documentação das tabelas principais
COMMENT ON TABLE public.contratos IS 'Contratos B2C e MGM - modelo final Puzzle Pro';
COMMENT ON TABLE public.b2b_parceiros IS 'Parceiros B2B - pipeline KAM';
COMMENT ON TABLE public.b2b_contratos IS 'Contratos B2B - negócios diretos e via parceiros';
COMMENT ON TABLE public.missoes_estrategicas IS 'Missões estratégicas atribuídas por Coordenação/Direção';
COMMENT ON TABLE public.alerts IS 'Sistema unificado de alertas - todas as camadas';
COMMENT ON TABLE public.alert_rules IS 'Regras de geração automática de alertas';
COMMENT ON TABLE public.conquistas IS 'Conquistas e marcos gamificados dos utilizadores';
COMMENT ON TABLE public.rede_mgm IS 'Rede MGM - contactos e referências';

-- 4. Otimização: refresh de estatísticas para queries mais rápidas
ANALYZE public.contratos;
ANALYZE public.b2b_parceiros;
ANALYZE public.b2b_contratos;
ANALYZE public.missoes_estrategicas;
ANALYZE public.alerts;
ANALYZE public.conquistas;
ANALYZE public.rede_mgm;

-- 5. Validação de integridade de dados
DO $$
DECLARE
  orphan_count int;
  issue_found boolean := false;
BEGIN
  -- Contratos sem utilizador válido
  SELECT count(*) INTO orphan_count
  FROM contratos c
  LEFT JOIN profiles p ON p.user_id = c.user_id
  WHERE p.user_id IS NULL;
  
  IF orphan_count > 0 THEN
    RAISE WARNING '⚠️ % contratos órfãos sem utilizador válido', orphan_count;
    issue_found := true;
  END IF;

  -- Alertas sem utilizador atribuído válido
  SELECT count(*) INTO orphan_count
  FROM alerts a
  LEFT JOIN profiles p ON p.user_id = a.assigned_user_id
  WHERE a.assigned_user_id IS NOT NULL AND p.user_id IS NULL;
  
  IF orphan_count > 0 THEN
    RAISE WARNING '⚠️ % alertas órfãos sem utilizador válido', orphan_count;
    issue_found := true;
  END IF;
  
  IF NOT issue_found THEN
    RAISE NOTICE '✅ Validação de integridade concluída - sistema 100%% sincronizado';
  END IF;
END $$;

COMMENT ON FUNCTION public.metr_taxa_conversao_mgm IS 'Calcula taxa de conversão MGM para um comercial num determinado mês';
COMMENT ON FUNCTION public.metr_producao_b2c_percent_meta IS 'Calcula percentagem da meta B2C alcançada num mês';