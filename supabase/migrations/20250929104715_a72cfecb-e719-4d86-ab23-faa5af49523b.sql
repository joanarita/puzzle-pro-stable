-- Update parametros_direcao table structure to support all B2B parameters
ALTER TABLE parametros_direcao 
ADD COLUMN IF NOT EXISTS nome_parametro TEXT,
ADD COLUMN IF NOT EXISTS alterado_por UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS data_alteracao TIMESTAMP WITH TIME ZONE DEFAULT now(),
ADD COLUMN IF NOT EXISTS descricao TEXT;

-- Update existing record and add new B2B parameters
UPDATE parametros_direcao 
SET nome_parametro = 'max_margem_parceiro',
    descricao = 'Margem máxima permitida para parceiros (%)'
WHERE chave = 'max_margem_parceiro';

-- Insert new B2B parameters
INSERT INTO parametros_direcao (chave, valor, nome_parametro, descricao) VALUES
('t_base_eur', '{"valor": 0.1}', 't_base_eur', 'Valor base T por unidade (€)'),
('margem_minima_kam', '{"percentual": 5}', 'margem_minima_kam', 'Margem mínima para KAM (%)'),
('cma_minimo_kwh', '{"valor": 10000}', 'cma_minimo_kwh', 'CMA mínimo para contratos válidos (kWh/ano)'),
('limiar_alerta_consumo', '{"valor": 5000}', 'limiar_alerta_consumo', 'Limiar de alerta de consumo mensal (kWh/mês)')
ON CONFLICT (chave) DO NOTHING;

-- Create parameters history table
CREATE TABLE IF NOT EXISTS parametros_historico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parametro_id UUID NOT NULL REFERENCES parametros_direcao(id),
  nome_parametro TEXT NOT NULL,
  valor_anterior JSONB,
  valor_novo JSONB NOT NULL,
  alterado_por UUID NOT NULL REFERENCES auth.users(id),
  data_alteracao TIMESTAMP WITH TIME ZONE DEFAULT now(),
  observacoes TEXT
);

-- Enable RLS on history table
ALTER TABLE parametros_historico ENABLE ROW LEVEL SECURITY;

-- Create policies for history table
CREATE POLICY "Direction can view all parameter history" 
ON parametros_historico 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "System can insert parameter history" 
ON parametros_historico 
FOR INSERT 
WITH CHECK (true);

-- Update parametros_direcao policies to be more specific
DROP POLICY IF EXISTS "Direction can manage all parameters" ON parametros_direcao;
DROP POLICY IF EXISTS "All authenticated users can read parameters" ON parametros_direcao;

CREATE POLICY "Direction can manage all parameters" 
ON parametros_direcao 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role = 'direcao'
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "All authenticated users can read parameters" 
ON parametros_direcao 
FOR SELECT 
USING (auth.role() = 'authenticated');

-- Create function to log parameter changes
CREATE OR REPLACE FUNCTION log_parameter_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if the valor field actually changed
  IF OLD.valor IS DISTINCT FROM NEW.valor THEN
    INSERT INTO parametros_historico (
      parametro_id,
      nome_parametro,
      valor_anterior,
      valor_novo,
      alterado_por,
      observacoes
    ) VALUES (
      NEW.id,
      NEW.nome_parametro,
      OLD.valor,
      NEW.valor,
      auth.uid(),
      'Alteração via interface de gestão'
    );
  END IF;
  
  -- Update metadata
  NEW.alterado_por = auth.uid();
  NEW.data_alteracao = now();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for parameter changes
DROP TRIGGER IF EXISTS trigger_log_parameter_changes ON parametros_direcao;
CREATE TRIGGER trigger_log_parameter_changes
  BEFORE UPDATE ON parametros_direcao
  FOR EACH ROW
  EXECUTE FUNCTION log_parameter_changes();