-- Fix security warning: Set search_path for validation function
DROP FUNCTION IF EXISTS validate_registos_contract_origins() CASCADE;

CREATE OR REPLACE FUNCTION validate_registos_contract_origins()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total_contratos INTEGER;
  total_origens INTEGER;
BEGIN
  -- Calculate total contracts
  total_contratos := COALESCE(NEW.contratos_energia, 0) + 
                     COALESCE(NEW.contratos_gas, 0) + 
                     COALESCE(NEW.num_at, 0) + 
                     COALESCE(NEW.contratos_solares, 0);
  
  -- Calculate total origins
  total_origens := COALESCE(NEW.origem_direto, 0) + 
                   COALESCE(NEW.origem_mgm, 0) + 
                   COALESCE(NEW.origem_parceiro_social, 0) + 
                   COALESCE(NEW.origem_parceiro_contrato, 0);
  
  -- Validate they match
  IF total_contratos != total_origens THEN
    RAISE EXCEPTION 'Total de contratos (%) não coincide com total de origens (%). Os dados devem ser coerentes.', 
                    total_contratos, total_origens;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate triggers
DROP TRIGGER IF EXISTS trg_validate_registos_insert ON registos_diarios;
CREATE TRIGGER trg_validate_registos_insert
  BEFORE INSERT ON registos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION validate_registos_contract_origins();

DROP TRIGGER IF EXISTS trg_validate_registos_update ON registos_diarios;
CREATE TRIGGER trg_validate_registos_update
  BEFORE UPDATE ON registos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION validate_registos_contract_origins();