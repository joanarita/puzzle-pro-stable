-- Create function to count unread alerts for a user
CREATE OR REPLACE FUNCTION public.alerts_unread_count(p_user uuid)
RETURNS int
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT count(*)::int
  FROM alerts
  WHERE (assigned_user_id = p_user OR (assigned_user_id IS NULL AND nivel <> 'direcao'))
    AND tipo IN ('notificacao', 'tarefa')
    AND read_at IS NULL;
$$;