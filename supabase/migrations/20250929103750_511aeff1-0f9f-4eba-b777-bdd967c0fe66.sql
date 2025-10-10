-- Create draft simulations table
CREATE TABLE IF NOT EXISTS b2b_simulacoes_rascunho (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kam_id UUID NOT NULL,
  nome_cenario TEXT NOT NULL,
  consumo_mensal_kwh INTEGER NOT NULL,
  duracao_meses INTEGER NOT NULL,
  cma_kwh INTEGER NOT NULL,
  k_margem INTEGER NOT NULL,
  comissao_calculada NUMERIC NOT NULL,
  distribuicao_comissao JSONB,
  cenarios_testados JSONB,
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE b2b_simulacoes_rascunho ENABLE ROW LEVEL SECURITY;

-- Create policies for draft simulations
CREATE POLICY "KAM can manage own draft simulations" 
ON b2b_simulacoes_rascunho 
FOR ALL 
USING (kam_id = auth.uid())
WITH CHECK (kam_id = auth.uid());

CREATE POLICY "Coordination can view all draft simulations" 
ON b2b_simulacoes_rascunho 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
));

-- Create alerts table for K margin notifications
CREATE TABLE IF NOT EXISTS b2b_k_margin_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kam_id UUID NOT NULL,
  simulation_id UUID,
  k_margem INTEGER NOT NULL,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('low_margin', 'high_margin')),
  comissao_calculada NUMERIC,
  consumo_mensal_kwh INTEGER,
  duracao_meses INTEGER,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE b2b_k_margin_alerts ENABLE ROW LEVEL SECURITY;

-- Create policies for alerts
CREATE POLICY "Coordination can manage all K margin alerts" 
ON b2b_k_margin_alerts 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "KAM can view own K margin alerts" 
ON b2b_k_margin_alerts 
FOR SELECT 
USING (kam_id = auth.uid());

-- Create function to generate K margin alerts
CREATE OR REPLACE FUNCTION generate_k_margin_alert()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if K is outside ideal range (10-25)
  IF NEW.k_margem < 10 OR NEW.k_margem > 25 THEN
    INSERT INTO b2b_k_margin_alerts (
      kam_id,
      simulation_id,
      k_margem,
      alert_type,
      comissao_calculada,
      consumo_mensal_kwh,
      duracao_meses
    ) VALUES (
      NEW.kam_id,
      NEW.id,
      NEW.k_margem,
      CASE WHEN NEW.k_margem < 10 THEN 'low_margin' ELSE 'high_margin' END,
      NEW.comissao_calculada,
      NEW.consumo_mensal_kwh,
      NEW.duracao_meses
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for draft simulations
CREATE TRIGGER trigger_k_margin_alert_draft
  AFTER INSERT ON b2b_simulacoes_rascunho
  FOR EACH ROW
  EXECUTE FUNCTION generate_k_margin_alert();

-- Create trigger for regular simulations  
CREATE TRIGGER trigger_k_margin_alert_regular
  AFTER INSERT ON b2b_simulacoes
  FOR EACH ROW
  EXECUTE FUNCTION generate_k_margin_alert();