-- Drop existing function
DROP FUNCTION IF EXISTS public.missoes_ativas(uuid);

-- Recreate missoes_ativas RPC function to filter fake missions and check creator role
CREATE OR REPLACE FUNCTION public.missoes_ativas(p_user_id uuid)
RETURNS TABLE (
  id uuid,
  titulo text,
  descricao text,
  meta_valor numeric,
  progresso numeric,
  concluida boolean,
  tipo text,
  meta_tipo text,
  recompensa_tipo text,
  recompensa_valor numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    me.id,
    me.titulo,
    me.descricao,
    me.meta_valor::numeric,
    COALESCE(mp.progresso_atual, 0)::numeric as progresso,
    COALESCE(mp.concluida, false) as concluida,
    me.tipo::text,
    me.meta_tipo,
    me.recompensa_tipo,
    COALESCE(me.recompensa_valor, 0)::numeric
  FROM missoes_estrategicas me
  LEFT JOIN progresso_missoes mp ON mp.missao_id = me.id AND mp.user_id = p_user_id
  INNER JOIN profiles p ON p.user_id = me.created_by
  WHERE me.ativa = true
    AND COALESCE(me.fake, false) = false
    AND p.role = 'direcao'
    AND (me.publico_alvo IS NULL OR me.publico_alvo = (
      SELECT role FROM profiles WHERE profiles.user_id = p_user_id
    ))
  ORDER BY me.created_at DESC;
END;
$$;