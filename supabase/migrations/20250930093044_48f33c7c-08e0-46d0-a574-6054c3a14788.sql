-- Create b2b_strategy_params table for strategic B2B configurations
CREATE TABLE IF NOT EXISTS public.b2b_strategy_params (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  t_base numeric NOT NULL DEFAULT 0.12,
  cma_minimo integer NOT NULL DEFAULT 12000,
  margem_min_kam numeric NOT NULL DEFAULT 10,
  margem_max_parceiro numeric NOT NULL DEFAULT 30,
  faixas_comissao jsonb DEFAULT '[]'::jsonb,
  val_proposta_dias integer DEFAULT 30,
  parcerias jsonb DEFAULT '{"social": false, "contrato": false, "outro": false}'::jsonb,
  governanca_alertas jsonb DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create audit log table for strategy params changes
CREATE TABLE IF NOT EXISTS public.b2b_strategy_params_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  param_id uuid REFERENCES public.b2b_strategy_params(id) ON DELETE CASCADE,
  parametro_alterado text NOT NULL,
  valor_anterior text,
  valor_novo text NOT NULL,
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.b2b_strategy_params ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_strategy_params_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for b2b_strategy_params
CREATE POLICY "Direction can manage strategy params"
  ON public.b2b_strategy_params
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'direcao'
    )
  );

CREATE POLICY "Coordination can read strategy params"
  ON public.b2b_strategy_params
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('coordenacao', 'direcao')
    )
  );

-- RLS Policies for b2b_strategy_params_history
CREATE POLICY "Direction can view history"
  ON public.b2b_strategy_params_history
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'direcao'
    )
  );

CREATE POLICY "Coordination can view history"
  ON public.b2b_strategy_params_history
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('coordenacao', 'direcao')
    )
  );

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_b2b_strategy_params_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_b2b_strategy_params_timestamp
  BEFORE UPDATE ON public.b2b_strategy_params
  FOR EACH ROW
  EXECUTE FUNCTION update_b2b_strategy_params_updated_at();

-- Trigger to log changes to history
CREATE OR REPLACE FUNCTION log_b2b_strategy_params_changes()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER log_b2b_strategy_params_changes_trigger
  AFTER UPDATE ON public.b2b_strategy_params
  FOR EACH ROW
  EXECUTE FUNCTION log_b2b_strategy_params_changes();

-- Insert default configuration
INSERT INTO public.b2b_strategy_params (t_base, cma_minimo, margem_min_kam, margem_max_parceiro)
VALUES (0.12, 12000, 10, 30)
ON CONFLICT DO NOTHING;