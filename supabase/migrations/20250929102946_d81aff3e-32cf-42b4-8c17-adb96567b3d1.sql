-- Create direction parameters table
CREATE TABLE IF NOT EXISTS parametros_direcao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT UNIQUE NOT NULL,
  valor JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE parametros_direcao ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Direction can manage all parameters" 
ON parametros_direcao 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role = 'direcao'
));

CREATE POLICY "All authenticated users can read parameters" 
ON parametros_direcao 
FOR SELECT 
USING (auth.role() = 'authenticated');

-- Insert initial max partner margin parameter
INSERT INTO parametros_direcao (chave, valor)
VALUES ('max_margem_parceiro', '{"percentual": 30}')
ON CONFLICT (chave) DO NOTHING;