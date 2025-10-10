-- Corrigir função para ter search_path seguro
CREATE OR REPLACE FUNCTION public.validate_mgm_contract()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se origem é MGM, deve ter um contacto MGM associado
  IF NEW.origem = 'mgm' AND NEW.origem_contacto_mgm_id IS NULL THEN
    RAISE EXCEPTION 'Contratos MGM devem ter um contacto associado';
  END IF;
  
  -- Se origem não é MGM, não deve ter contacto MGM
  IF NEW.origem != 'mgm' AND NEW.origem_contacto_mgm_id IS NOT NULL THEN
    NEW.origem_contacto_mgm_id = NULL;
  END IF;
  
  RETURN NEW;
END;
$$;