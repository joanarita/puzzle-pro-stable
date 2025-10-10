-- Fix search_path for b2b_strategy_params functions
DROP TRIGGER IF EXISTS update_b2b_strategy_params_timestamp ON public.b2b_strategy_params;
DROP TRIGGER IF EXISTS log_b2b_strategy_params_changes_trigger ON public.b2b_strategy_params;
DROP FUNCTION IF EXISTS update_b2b_strategy_params_updated_at();
DROP FUNCTION IF EXISTS log_b2b_strategy_params_changes();

-- Recreate update function with search_path set
CREATE OR REPLACE FUNCTION update_b2b_strategy_params_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Recreate log function with search_path set
CREATE OR REPLACE FUNCTION log_b2b_strategy_params_changes()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log t_base changes
  IF OLD.t_base IS DISTINCT FROM NEW.t_base THEN
    INSERT INTO public.b2b_strategy_params_history (param_id, parametro_alterado, valor_anterior, valor_novo, updated_by)
    VALUES (NEW.id, 'T Base (€/kWh)', OLD.t_base::text, NEW.t_base::text, auth.uid());
  END IF;
  
  -- Log cma_minimo changes
  IF OLD.cma_minimo IS DISTINCT FROM NEW.cma_minimo THEN
    INSERT INTO public.b2b_strategy_params_history (param_id, parametro_alterado, valor_anterior, valor_novo, updated_by)
    VALUES (NEW.id, 'CMA Mínimo (kWh/ano)', OLD.cma_minimo::text, NEW.cma_minimo::text, auth.uid());
  END IF;
  
  -- Log margem_min_kam changes
  IF OLD.margem_min_kam IS DISTINCT FROM NEW.margem_min_kam THEN
    INSERT INTO public.b2b_strategy_params_history (param_id, parametro_alterado, valor_anterior, valor_novo, updated_by)
    VALUES (NEW.id, 'Margem K Mínima KAM (%)', OLD.margem_min_kam::text, NEW.margem_min_kam::text, auth.uid());
  END IF;
  
  -- Log margem_max_parceiro changes
  IF OLD.margem_max_parceiro IS DISTINCT FROM NEW.margem_max_parceiro THEN
    INSERT INTO public.b2b_strategy_params_history (param_id, parametro_alterado, valor_anterior, valor_novo, updated_by)
    VALUES (NEW.id, 'Margem Máxima Parceiro (%)', OLD.margem_max_parceiro::text, NEW.margem_max_parceiro::text, auth.uid());
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate triggers
CREATE TRIGGER update_b2b_strategy_params_timestamp
  BEFORE UPDATE ON public.b2b_strategy_params
  FOR EACH ROW
  EXECUTE FUNCTION update_b2b_strategy_params_updated_at();

CREATE TRIGGER log_b2b_strategy_params_changes_trigger
  AFTER UPDATE ON public.b2b_strategy_params
  FOR EACH ROW
  EXECUTE FUNCTION log_b2b_strategy_params_changes();