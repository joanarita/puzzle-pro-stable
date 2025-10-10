-- Criar tabela de extras configuráveis para Clube Premium
CREATE TABLE IF NOT EXISTS public.clube_premium_extras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('individual', 'loja', 'global')),
  metrica VARCHAR(50) NOT NULL,
  valor_objetivo NUMERIC NOT NULL,
  percentagem NUMERIC NOT NULL CHECK (percentagem > 0 AND percentagem <= 0.10),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Criar tabela para rastrear extras alcançados por utilizador
CREATE TABLE IF NOT EXISTS public.clube_premium_extras_alcancados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  extra_id UUID NOT NULL REFERENCES public.clube_premium_extras(id) ON DELETE CASCADE,
  valor_alcancado NUMERIC NOT NULL,
  data_alcance TIMESTAMP WITH TIME ZONE DEFAULT now(),
  mes_referencia DATE NOT NULL,
  UNIQUE(user_id, extra_id, mes_referencia)
);

-- Comentários
COMMENT ON TABLE public.clube_premium_extras IS 'Regras de extras configuráveis pela Direção para o Clube Premium';
COMMENT ON TABLE public.clube_premium_extras_alcancados IS 'Histórico de extras alcançados por cada utilizador Premium';

-- Índices para performance
CREATE INDEX idx_extras_alcancados_user ON public.clube_premium_extras_alcancados(user_id);
CREATE INDEX idx_extras_alcancados_mes ON public.clube_premium_extras_alcancados(mes_referencia);
CREATE INDEX idx_extras_ativos ON public.clube_premium_extras(ativo) WHERE ativo = true;

-- RLS Policies
ALTER TABLE public.clube_premium_extras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clube_premium_extras_alcancados ENABLE ROW LEVEL SECURITY;

-- Direção pode gerir extras
CREATE POLICY "Direção pode gerir extras"
ON public.clube_premium_extras
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'direcao'
  )
);

-- Todos podem ler extras ativos
CREATE POLICY "Todos podem ler extras ativos"
ON public.clube_premium_extras
FOR SELECT
USING (ativo = true);

-- Sistema pode inserir extras alcançados
CREATE POLICY "Sistema pode inserir extras alcançados"
ON public.clube_premium_extras_alcancados
FOR INSERT
WITH CHECK (true);

-- Utilizadores podem ver os seus extras
CREATE POLICY "Utilizadores podem ver seus extras"
ON public.clube_premium_extras_alcancados
FOR SELECT
USING (user_id = auth.uid());

-- Coordenação e Direção podem ver todos os extras alcançados
CREATE POLICY "Gestão pode ver todos extras alcançados"
ON public.clube_premium_extras_alcancados
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role IN ('coordenacao', 'direcao')
  )
);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_clube_premium_extras_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_clube_premium_extras_updated_at
BEFORE UPDATE ON public.clube_premium_extras
FOR EACH ROW
EXECUTE FUNCTION update_clube_premium_extras_updated_at();