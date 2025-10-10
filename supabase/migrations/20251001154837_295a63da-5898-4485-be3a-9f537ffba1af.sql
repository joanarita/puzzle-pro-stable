-- ============================================
-- SUPERMÓDULO REDE MGM INTELIGENTE - FASE 1
-- ============================================

-- 1. Adicionar coluna motivo_perda à rede_mgm (se não existir)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'rede_mgm' AND column_name = 'motivo_perda'
  ) THEN
    ALTER TABLE rede_mgm ADD COLUMN motivo_perda TEXT;
  END IF;
END $$;

-- 2. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_rede_mgm_comercial_estado ON rede_mgm(comercial_id, estado);
CREATE INDEX IF NOT EXISTS idx_rede_mgm_origem ON rede_mgm(origem);
CREATE INDEX IF NOT EXISTS idx_rede_mgm_updated_at ON rede_mgm(updated_at);
CREATE INDEX IF NOT EXISTS idx_tarefas_comerciais_mgm ON tarefas_comerciais(contacto_mgm_id) WHERE contacto_mgm_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tarefas_comerciais_estado_prazo ON tarefas_comerciais(estado, prazo);

-- 3. Criar função para gerar tarefa automática
CREATE OR REPLACE FUNCTION create_mgm_task(
  p_contacto_id UUID,
  p_tipo TEXT,
  p_descricao TEXT,
  p_prazo_horas INTEGER
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comercial_id UUID;
  v_task_id UUID;
BEGIN
  -- Obter comercial_id do contacto
  SELECT comercial_id INTO v_comercial_id
  FROM rede_mgm
  WHERE id = p_contacto_id;
  
  IF v_comercial_id IS NULL THEN
    RAISE EXCEPTION 'Contacto MGM não encontrado';
  END IF;
  
  -- Criar tarefa
  INSERT INTO tarefas_comerciais (
    comercial_id,
    contacto_mgm_id,
    titulo,
    descricao,
    tipo,
    estado,
    prazo
  ) VALUES (
    v_comercial_id,
    p_contacto_id,
    CASE p_tipo
      WHEN 'contactar_mgm' THEN 'Contactar novo lead MGM'
      WHEN 'expansao_rede' THEN 'Expandir rede MGM - Pedir referências'
      WHEN 'follow_up_perda' THEN 'Follow-up de lead perdido'
      WHEN 'reativacao' THEN 'Reativar contacto inativo'
      ELSE 'Tarefa MGM'
    END,
    p_descricao,
    p_tipo,
    'pendente',
    NOW() + (p_prazo_horas || ' hours')::INTERVAL
  )
  RETURNING id INTO v_task_id;
  
  RETURN v_task_id;
END;
$$;

-- 4. Trigger: Novo contacto → Tarefa de contacto inicial (48h)
CREATE OR REPLACE FUNCTION trigger_new_mgm_contact()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Criar tarefa automática para contactar (48h)
  PERFORM create_mgm_task(
    NEW.id,
    'contactar_mgm',
    'Novo contacto MGM: ' || NEW.nome || '. Telefone: ' || NEW.telefone || 
    CASE WHEN NEW.origem = 'mgm' THEN ' (Indicado por referência MGM)' ELSE '' END,
    48
  );
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_new_mgm_contact ON rede_mgm;
CREATE TRIGGER on_new_mgm_contact
  AFTER INSERT ON rede_mgm
  FOR EACH ROW
  EXECUTE FUNCTION trigger_new_mgm_contact();

-- 5. Trigger: Contacto convertido → Tarefa de expansão de rede (7 dias)
CREATE OR REPLACE FUNCTION trigger_mgm_converted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se mudou para convertido
  IF NEW.estado = 'convertido' AND OLD.estado != 'convertido' THEN
    -- Criar tarefa de expansão de rede
    PERFORM create_mgm_task(
      NEW.id,
      'expansao_rede',
      'Cliente convertido: ' || NEW.nome || '. Pedir 2 novos contactos de referência para expandir a rede MGM.',
      168 -- 7 dias
    );
  END IF;
  
  -- Se mudou para sem_interesse (perdido)
  IF NEW.estado = 'sem_interesse' AND OLD.estado != 'sem_interesse' THEN
    -- Criar tarefa de follow-up
    PERFORM create_mgm_task(
      NEW.id,
      'follow_up_perda',
      'Lead perdido: ' || NEW.nome || '. Ligar para entender o motivo e tentar propor alternativa.' ||
      CASE WHEN NEW.motivo_perda IS NOT NULL THEN ' Motivo: ' || NEW.motivo_perda ELSE '' END,
      72 -- 3 dias
    );
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_mgm_estado_change ON rede_mgm;
CREATE TRIGGER on_mgm_estado_change
  AFTER UPDATE OF estado ON rede_mgm
  FOR EACH ROW
  WHEN (OLD.estado IS DISTINCT FROM NEW.estado)
  EXECUTE FUNCTION trigger_mgm_converted();

-- 6. Função para marcar tarefas expiradas
CREATE OR REPLACE FUNCTION mark_expired_mgm_tasks()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE tarefas_comerciais
  SET estado = 'expirada'
  WHERE estado = 'pendente'
    AND prazo < NOW()
    AND contacto_mgm_id IS NOT NULL;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- 7. Função para criar tarefas de reativação (contactos inativos há +14 dias)
CREATE OR REPLACE FUNCTION create_reactivation_tasks()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_contacto RECORD;
BEGIN
  -- Encontrar contactos sem atividade há 14+ dias que não estão convertidos ou perdidos
  FOR v_contacto IN
    SELECT DISTINCT rm.id, rm.nome, rm.comercial_id
    FROM rede_mgm rm
    WHERE rm.estado IN ('nao_contactado', 'em_contacto')
      AND rm.updated_at < (NOW() - INTERVAL '14 days')
      AND NOT EXISTS (
        SELECT 1 FROM tarefas_comerciais tc
        WHERE tc.contacto_mgm_id = rm.id
          AND tc.tipo = 'reativacao'
          AND tc.estado = 'pendente'
          AND tc.created_at > (NOW() - INTERVAL '14 days')
      )
  LOOP
    -- Criar tarefa de reativação
    PERFORM create_mgm_task(
      v_contacto.id,
      'reativacao',
      'Contacto inativo há +14 dias: ' || v_contacto.nome || '. Fazer follow-up urgente.',
      24 -- 24h
    );
    
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$;

-- 8. View para estatísticas MGM por comercial
CREATE OR REPLACE VIEW mgm_stats_by_user AS
SELECT
  rm.comercial_id,
  COUNT(DISTINCT rm.id) as total_contactos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END) as convertidos,
  COUNT(DISTINCT CASE WHEN rm.estado = 'em_contacto' THEN rm.id END) as em_contacto,
  COUNT(DISTINCT CASE WHEN rm.estado = 'nao_contactado' THEN rm.id END) as nao_contactados,
  COUNT(DISTINCT CASE WHEN rm.estado = 'sem_interesse' THEN rm.id END) as perdidos,
  COUNT(DISTINCT CASE WHEN rm.origem = 'mgm' THEN rm.id END) as origem_mgm,
  COUNT(DISTINCT CASE WHEN rm.origem = 'direto' THEN rm.id END) as origem_direto,
  COUNT(DISTINCT CASE WHEN rm.origem = 'social' THEN rm.id END) as origem_social,
  COUNT(DISTINCT CASE WHEN rm.origem = 'contrato' THEN rm.id END) as origem_contrato,
  COUNT(DISTINCT CASE WHEN rm.pai_contacto_id IS NULL THEN rm.id END) as raizes,
  ROUND(
    CASE WHEN COUNT(DISTINCT rm.id) > 0 
    THEN (COUNT(DISTINCT CASE WHEN rm.estado = 'convertido' THEN rm.id END)::NUMERIC / COUNT(DISTINCT rm.id)::NUMERIC) * 100
    ELSE 0 END, 2
  ) as taxa_conversao,
  COUNT(DISTINCT CASE WHEN tc.estado = 'pendente' THEN tc.id END) as tarefas_pendentes,
  COUNT(DISTINCT CASE WHEN tc.estado = 'concluida' THEN tc.id END) as tarefas_concluidas,
  COUNT(DISTINCT CASE WHEN tc.estado = 'expirada' THEN tc.id END) as tarefas_expiradas,
  MAX(rm.created_at) as ultimo_contacto_adicionado
FROM rede_mgm rm
LEFT JOIN tarefas_comerciais tc ON tc.contacto_mgm_id = rm.id
GROUP BY rm.comercial_id;

-- 9. Garantir que tarefas MGM sejam visíveis pelos donos
-- (As policies já existem em tarefas_comerciais, mas vamos garantir)

-- 10. Comentários para documentação
COMMENT ON FUNCTION create_mgm_task IS 'Cria tarefa MGM automática com prazo configurável';
COMMENT ON FUNCTION trigger_new_mgm_contact IS 'Trigger: cria tarefa de contacto inicial ao adicionar novo contacto MGM';
COMMENT ON FUNCTION trigger_mgm_converted IS 'Trigger: cria tarefas de expansão/follow-up baseado em mudança de estado';
COMMENT ON FUNCTION mark_expired_mgm_tasks IS 'Marca tarefas MGM como expiradas se prazo passou';
COMMENT ON FUNCTION create_reactivation_tasks IS 'Cria tarefas de reativação para contactos inativos há +14 dias';
COMMENT ON VIEW mgm_stats_by_user IS 'Estatísticas consolidadas MGM por comercial (contactos + tarefas)';