-- Tabela de Missões Estratégicas
CREATE TABLE IF NOT EXISTS public.missoes_estrategicas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT NOT NULL CHECK (tipo IN ('diaria', 'semanal', 'mensal', 'pontual')),
  meta_valor INTEGER NOT NULL,
  meta_tipo TEXT NOT NULL, -- 'contratos', 'followups', 'reunioes', etc
  recompensa_tipo TEXT NOT NULL CHECK (recompensa_tipo IN ('dinheiro', 'premio')),
  recompensa_valor NUMERIC,
  recompensa_descricao TEXT,
  data_inicio DATE,
  data_fim DATE,
  ativo BOOLEAN DEFAULT true,
  target_roles JSONB DEFAULT '["comercial", "kam"]'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Campanhas
CREATE TABLE IF NOT EXISTS public.campanhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  descricao TEXT,
  data_inicio DATE NOT NULL,
  data_fim DATE NOT NULL,
  regras_desbloqueio JSONB DEFAULT '{}'::jsonb,
  recompensas JSONB DEFAULT '[]'::jsonb,
  puzzle_pieces_reward INTEGER DEFAULT 0,
  ativo BOOLEAN DEFAULT true,
  target_roles JSONB DEFAULT '["comercial", "kam"]'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Configuração do Modelo de Partilha
CREATE TABLE IF NOT EXISTS public.modelo_partilha_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  percentagem_base NUMERIC DEFAULT 25 CHECK (percentagem_base >= 0 AND percentagem_base <= 100),
  percentagem_maxima NUMERIC DEFAULT 35 CHECK (percentagem_maxima >= 0 AND percentagem_maxima <= 100),
  criterios_extras JSONB DEFAULT '{
    "qualidade_registos": {"peso": 2, "ativo": true},
    "zero_atrasos": {"peso": 3, "ativo": true},
    "missoes_concluidas": {"peso": 5, "ativo": true}
  }'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inserir configuração padrão se não existir
INSERT INTO public.modelo_partilha_config (id, percentagem_base, percentagem_maxima)
VALUES ('00000000-0000-0000-0000-000000000001', 25, 35)
ON CONFLICT (id) DO NOTHING;

-- Tabela de Utilizadores com Acesso Premium
CREATE TABLE IF NOT EXISTS public.modelo_partilha_usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ativo BOOLEAN DEFAULT true,
  percentagem_atual NUMERIC DEFAULT 25,
  extras_acumulados JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- Tabela de Progresso de Missões
CREATE TABLE IF NOT EXISTS public.missoes_progresso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  missao_id UUID REFERENCES public.missoes_estrategicas(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  progresso_atual INTEGER DEFAULT 0,
  concluida BOOLEAN DEFAULT false,
  data_conclusao TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(missao_id, user_id)
);

-- Enable RLS
ALTER TABLE public.missoes_estrategicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campanhas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelo_partilha_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelo_partilha_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missoes_progresso ENABLE ROW LEVEL SECURITY;

-- RLS Policies para missoes_estrategicas
CREATE POLICY "Direção full access missoes" ON public.missoes_estrategicas
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao')
  );

CREATE POLICY "Coordenação read missoes" ON public.missoes_estrategicas
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao'))
  );

CREATE POLICY "Users can view active missoes" ON public.missoes_estrategicas
  FOR SELECT USING (ativo = true);

-- RLS Policies para campanhas
CREATE POLICY "Direção full access campanhas" ON public.campanhas
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao')
  );

CREATE POLICY "Coordenação read campanhas" ON public.campanhas
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao'))
  );

CREATE POLICY "Users can view active campanhas" ON public.campanhas
  FOR SELECT USING (ativo = true);

-- RLS Policies para modelo_partilha_config
CREATE POLICY "Direção full access partilha config" ON public.modelo_partilha_config
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao')
  );

CREATE POLICY "Everyone can read partilha config" ON public.modelo_partilha_config
  FOR SELECT USING (true);

-- RLS Policies para modelo_partilha_usuarios
CREATE POLICY "Direção full access partilha users" ON public.modelo_partilha_usuarios
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao')
  );

CREATE POLICY "Users can view own partilha status" ON public.modelo_partilha_usuarios
  FOR SELECT USING (user_id = auth.uid());

-- RLS Policies para missoes_progresso
CREATE POLICY "Direção full access missoes progresso" ON public.missoes_progresso
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao')
  );

CREATE POLICY "Users can view own progresso" ON public.missoes_progresso
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own progresso" ON public.missoes_progresso
  FOR UPDATE USING (user_id = auth.uid());

-- Triggers para updated_at
CREATE TRIGGER update_missoes_estrategicas_updated_at
  BEFORE UPDATE ON public.missoes_estrategicas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_campanhas_updated_at
  BEFORE UPDATE ON public.campanhas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_modelo_partilha_config_updated_at
  BEFORE UPDATE ON public.modelo_partilha_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_modelo_partilha_usuarios_updated_at
  BEFORE UPDATE ON public.modelo_partilha_usuarios
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_missoes_progresso_updated_at
  BEFORE UPDATE ON public.missoes_progresso
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes para performance
CREATE INDEX idx_missoes_estrategicas_ativo ON public.missoes_estrategicas(ativo);
CREATE INDEX idx_campanhas_ativo ON public.campanhas(ativo);
CREATE INDEX idx_modelo_partilha_usuarios_user_id ON public.modelo_partilha_usuarios(user_id);
CREATE INDEX idx_missoes_progresso_user_id ON public.missoes_progresso(user_id);
CREATE INDEX idx_missoes_progresso_missao_id ON public.missoes_progresso(missao_id);