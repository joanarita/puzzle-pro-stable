-- Create registos_diarios table for daily records
CREATE TABLE IF NOT EXISTS public.registos_diarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data_registo DATE NOT NULL DEFAULT CURRENT_DATE,
  contratos_energia INTEGER NOT NULL DEFAULT 0,
  contratos_gas INTEGER NOT NULL DEFAULT 0,
  num_at INTEGER NOT NULL DEFAULT 0,
  contratos_solares INTEGER NOT NULL DEFAULT 0,
  num_modulos_solares INTEGER NOT NULL DEFAULT 0,
  pessoas_atendidas INTEGER NOT NULL DEFAULT 0,
  origem_direto INTEGER NOT NULL DEFAULT 0,
  origem_mgm INTEGER NOT NULL DEFAULT 0,
  origem_parceiro_social INTEGER NOT NULL DEFAULT 0,
  origem_parceiro_contrato INTEGER NOT NULL DEFAULT 0,
  loja_nome TEXT,
  substituicao_ativa BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'rejeitado')),
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  aprovado_por UUID REFERENCES auth.users(id),
  data_aprovacao TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, data_registo)
);

-- Enable RLS
ALTER TABLE public.registos_diarios ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own registos"
  ON public.registos_diarios FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own registos"
  ON public.registos_diarios FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own pending registos"
  ON public.registos_diarios FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pendente')
  WITH CHECK (auth.uid() = user_id AND status = 'pendente');

CREATE POLICY "Coordination can view all registos"
  ON public.registos_diarios FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
    )
  );

CREATE POLICY "Coordination can update registos status"
  ON public.registos_diarios FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_registos_diarios_updated_at
  BEFORE UPDATE ON public.registos_diarios
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster queries
CREATE INDEX idx_registos_diarios_user_date ON public.registos_diarios(user_id, data_registo DESC);
CREATE INDEX idx_registos_diarios_status ON public.registos_diarios(status);
CREATE INDEX idx_registos_diarios_loja ON public.registos_diarios(loja_nome) WHERE loja_nome IS NOT NULL;