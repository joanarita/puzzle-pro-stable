-- ============================================
-- Remover todas as tabelas do módulo de gamificação
-- ============================================
DROP TABLE IF EXISTS public.conquistas CASCADE;
DROP TABLE IF EXISTS public.puzzle_progress CASCADE;
DROP TABLE IF EXISTS public.puzzle CASCADE;
DROP TABLE IF EXISTS public.comissoes CASCADE;
DROP TABLE IF EXISTS public.contratos CASCADE;

-- ============================================
-- Criar tabelas de Gamificação e Gestão de Contratos
-- ============================================

-- Tabela de contratos registados (registos diários)
CREATE TABLE public.contratos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('Direto', 'MGM', 'Social', 'Contrato')),
  origem VARCHAR(20) NOT NULL CHECK (origem IN ('Comercial', 'KAM')),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  data_registo DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_contratos_user_id ON public.contratos(user_id);
CREATE INDEX idx_contratos_data_registo ON public.contratos(data_registo);
CREATE INDEX idx_contratos_user_data ON public.contratos(user_id, data_registo);

-- RLS para contratos
ALTER TABLE public.contratos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own contracts"
ON public.contratos FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert own contracts"
ON public.contratos FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own contracts"
ON public.contratos FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Coordination can view all contracts"
ON public.contratos FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role IN ('coordenacao', 'direcao')
));

CREATE POLICY "Direction can manage all contracts"
ON public.contratos FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role = 'direcao'
));

-- Tabela de comissões mensais
CREATE TABLE public.comissoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mes DATE NOT NULL,
  contratos_totais INTEGER DEFAULT 0,
  valor_comissao NUMERIC(10,2) DEFAULT 0,
  valor_clube_premium_bruto NUMERIC(10,2) DEFAULT 0,
  valor_clube_premium_liquido NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, mes)
);

-- Índices para comissões
CREATE INDEX idx_comissoes_user_id ON public.comissoes(user_id);
CREATE INDEX idx_comissoes_mes ON public.comissoes(mes);

-- RLS para comissões
ALTER TABLE public.comissoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own commissions"
ON public.comissoes FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert own commissions"
ON public.comissoes FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own commissions"
ON public.comissoes FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Coordination can view all commissions"
ON public.comissoes FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role IN ('coordenacao', 'direcao')
));

CREATE POLICY "Direction can manage all commissions"
ON public.comissoes FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role = 'direcao'
));

-- Puzzle Mágico (configuração global)
CREATE TABLE public.puzzle (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  periodo_inicio DATE NOT NULL,
  periodo_fim DATE NOT NULL,
  total_pecas INTEGER NOT NULL CHECK (total_pecas > 0),
  imagem_final TEXT,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- RLS para puzzle
ALTER TABLE public.puzzle ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active puzzles"
ON public.puzzle FOR SELECT TO authenticated
USING (ativo = true);

CREATE POLICY "Direction can manage puzzles"
ON public.puzzle FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role = 'direcao'
));

-- Progresso de cada utilizador no puzzle
CREATE TABLE public.puzzle_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  puzzle_id UUID NOT NULL REFERENCES public.puzzle(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pecas_desbloqueadas INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(puzzle_id, user_id)
);

-- Índices para puzzle progress
CREATE INDEX idx_puzzle_progress_user ON public.puzzle_progress(user_id);
CREATE INDEX idx_puzzle_progress_puzzle ON public.puzzle_progress(puzzle_id);

-- RLS para puzzle progress
ALTER TABLE public.puzzle_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own puzzle progress"
ON public.puzzle_progress FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert own puzzle progress"
ON public.puzzle_progress FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own puzzle progress"
ON public.puzzle_progress FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Coordination can view all puzzle progress"
ON public.puzzle_progress FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role IN ('coordenacao', 'direcao')
));

CREATE POLICY "Direction can manage all puzzle progress"
ON public.puzzle_progress FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role = 'direcao'
));

-- Histórico de conquistas
CREATE TABLE public.conquistas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  recompensa TEXT,
  tipo TEXT,
  pontos INTEGER DEFAULT 0,
  data TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para conquistas
CREATE INDEX idx_conquistas_user ON public.conquistas(user_id);
CREATE INDEX idx_conquistas_data ON public.conquistas(data DESC);

-- RLS para conquistas
ALTER TABLE public.conquistas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own achievements"
ON public.conquistas FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "System can create achievements"
ON public.conquistas FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Coordination can view all achievements"
ON public.conquistas FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role IN ('coordenacao', 'direcao')
));

CREATE POLICY "Direction can manage all achievements"
ON public.conquistas FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.role = 'direcao'
));

-- Triggers para atualizar updated_at
CREATE TRIGGER update_comissoes_updated_at
  BEFORE UPDATE ON public.comissoes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_puzzle_updated_at
  BEFORE UPDATE ON public.puzzle
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_puzzle_progress_updated_at
  BEFORE UPDATE ON public.puzzle_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();