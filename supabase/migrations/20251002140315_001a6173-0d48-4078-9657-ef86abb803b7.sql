-- Add validation constraint to ensure contract totals match origin totals
-- This prevents inconsistent data at the database level

CREATE OR REPLACE FUNCTION validate_registos_contract_origins()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Create trigger for INSERT operations
DROP TRIGGER IF EXISTS trg_validate_registos_insert ON registos_diarios;
CREATE TRIGGER trg_validate_registos_insert
  BEFORE INSERT ON registos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION validate_registos_contract_origins();

-- Create trigger for UPDATE operations
DROP TRIGGER IF EXISTS trg_validate_registos_update ON registos_diarios;
CREATE TRIGGER trg_validate_registos_update
  BEFORE UPDATE ON registos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION validate_registos_contract_origins();