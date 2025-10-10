-- Drop existing functions that need to be recreated
DROP FUNCTION IF EXISTS public.alerts_resumo_user(uuid);
DROP FUNCTION IF EXISTS public.alerts_lista_user(uuid, text);
DROP FUNCTION IF EXISTS public.alerts_resumo_loja(uuid);

-- Create function to get user alert summary
CREATE OR REPLACE FUNCTION public.alerts_resumo_user(p_user uuid)
RETURNS TABLE(
  total integer,
  pendentes integer,
  vencidas integer,
  para_hoje integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    COUNT(*)::int as total,
    COUNT(*) FILTER (WHERE estado = 'pendente')::int as pendentes,
    COUNT(*) FILTER (WHERE estado = 'vencido')::int as vencidas,
    COUNT(*) FILTER (WHERE due_at::date = CURRENT_DATE AND estado = 'pendente')::int as para_hoje
  FROM alerts
  WHERE assigned_user_id = p_user OR (assigned_user_id IS NULL AND nivel <> 'direcao');
$$;

-- Create function to get user alert list by type
CREATE OR REPLACE FUNCTION public.alerts_lista_user(p_user uuid, p_tipo text)
RETURNS TABLE(
  id uuid,
  tipo alert_tipo,
  titulo text,
  descricao text,
  prioridade alert_prioridade,
  estado alert_estado,
  due_at timestamp with time zone,
  link_deep text,
  created_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    id,
    tipo,
    titulo,
    descricao,
    prioridade,
    estado,
    due_at,
    link_deep,
    created_at
  FROM alerts
  WHERE (assigned_user_id = p_user OR (assigned_user_id IS NULL AND nivel <> 'direcao'))
    AND tipo = p_tipo::alert_tipo
  ORDER BY 
    CASE WHEN estado = 'vencido' THEN 1 ELSE 2 END,
    COALESCE(due_at, created_at) ASC
  LIMIT 50;
$$;

-- Create function to get store alert summary
CREATE OR REPLACE FUNCTION public.alerts_resumo_loja(p_loja uuid)
RETURNS TABLE(
  total integer,
  criticos integer,
  altas integer,
  medias integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    COUNT(*)::int as total,
    COUNT(*) FILTER (WHERE prioridade = 'critica')::int as criticos,
    COUNT(*) FILTER (WHERE prioridade = 'alta')::int as altas,
    COUNT(*) FILTER (WHERE prioridade = 'media')::int as medias
  FROM alerts
  WHERE loja_id = p_loja
    AND estado IN ('pendente', 'em_progresso', 'vencido');
$$;

-- Insert sample alert data for testing
-- Note: Replace :user_comercial and :loja_id with actual UUIDs when testing
INSERT INTO alerts (tipo, titulo, descricao, nivel, prioridade, due_at, link_deep, estado)
VALUES
  ('tarefa', 'Follow-up: ACME Corp', 'Ligar para validar proposta enviada ontem', 'comercial', 'alta', now() + interval '1 day', '/kam/crm-b2b', 'pendente'),
  ('notificacao', 'Parabéns! Peça do puzzle desbloqueada', 'Missão "Fechar 5 contratos" foi concluída', 'comercial', 'baixa', null, '/comercial/puzzle-magico', 'pendente'),
  ('alerta', 'Meta mensal em risco', 'Estás 20% abaixo da meta deste mês', 'comercial', 'media', now() + interval '7 days', '/comercial/dashboard', 'pendente'),
  ('tarefa', 'Contactar cliente XYZ', 'Cliente solicitou orçamento urgente', 'comercial', 'critica', now() - interval '1 day', '/kam/crm-b2b', 'vencido');