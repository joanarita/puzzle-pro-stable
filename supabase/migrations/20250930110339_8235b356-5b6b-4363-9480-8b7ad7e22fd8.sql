-- Tabela para configurações de alertas globais
CREATE TABLE public.direction_alert_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL,
  parametro TEXT NOT NULL,
  valor_limite NUMERIC NOT NULL,
  comparacao TEXT NOT NULL CHECK (comparacao IN ('maior', 'menor', 'igual')),
  ativo BOOLEAN DEFAULT true,
  notificar_email BOOLEAN DEFAULT true,
  notificar_inapp BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id)
);

-- Enable RLS
ALTER TABLE public.direction_alert_configs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Direction can manage alert configs"
  ON public.direction_alert_configs
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'direcao'
    )
  );

CREATE POLICY "Coordination can view alert configs"
  ON public.direction_alert_configs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_direction_alert_configs_updated_at
  BEFORE UPDATE ON public.direction_alert_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default alert configurations
INSERT INTO public.direction_alert_configs (nome, tipo, parametro, valor_limite, comparacao, ativo) VALUES
  ('Receita Mensal Baixa', 'financeiro', 'receita_mensal', 50000, 'menor', true),
  ('Taxa Conversão MGM Baixa', 'mgm', 'taxa_conversao', 20, 'menor', true),
  ('Loja Inativa', 'b2c', 'dias_sem_contrato', 7, 'maior', true),
  ('Pipeline B2B Parado', 'b2b', 'dias_sem_atividade', 14, 'maior', true),
  ('Margem B2B Crítica', 'b2b', 'margem_percentual', 10, 'menor', true);