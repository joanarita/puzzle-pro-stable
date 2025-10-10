-- Add status column if it doesn't exist (should already exist based on estado field)
-- The lojas table already has 'estado' which serves as status

-- Create function to delete store with security checks
CREATE OR REPLACE FUNCTION delete_loja(loja_id UUID)
RETURNS void 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_role TEXT;
  v_store_status TEXT;
  v_has_production BOOLEAN;
BEGIN
  -- Get current user's role
  SELECT role INTO v_user_role
  FROM profiles
  WHERE user_id = auth.uid();
  
  -- Check if user is direção
  IF v_user_role != 'direcao' THEN
    RAISE EXCEPTION 'Apenas direção pode eliminar lojas';
  END IF;
  
  -- Get store status
  SELECT estado INTO v_store_status
  FROM lojas
  WHERE id = loja_id;
  
  IF v_store_status IS NULL THEN
    RAISE EXCEPTION 'Loja não encontrada';
  END IF;
  
  -- Check if store has any production/contracts
  SELECT EXISTS (
    SELECT 1 
    FROM b2b_contratos 
    WHERE loja_id = delete_loja.loja_id
    LIMIT 1
  ) INTO v_has_production;
  
  -- Only allow deletion if store is inactive OR has no production
  IF v_store_status = 'ativa' AND v_has_production THEN
    RAISE EXCEPTION 'Não podes eliminar lojas ativas com produção registada';
  END IF;
  
  -- Delete the store
  DELETE FROM lojas WHERE id = loja_id;
  
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION delete_loja(UUID) TO authenticated;