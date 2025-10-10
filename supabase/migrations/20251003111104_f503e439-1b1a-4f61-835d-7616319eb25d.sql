-- ============================================
-- Tabelas de Missões e Campanhas para Puzzle Mágico
-- ============================================

-- Tabela de missões
CREATE TABLE IF NOT EXISTS public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  tipo TEXT NOT NULL,
  objetivo INTEGER NOT NULL CHECK (objetivo > 0),
  progresso INTEGER DEFAULT 0,
  recompensa TEXT NOT NULL,
  pontos INTEGER DEFAULT 0,
  ativo BOOLEAN DEFAULT true,
  role_especifico TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para missões
CREATE INDEX IF NOT EXISTS idx_missions_ativo ON public.missions(ativo);
CREATE INDEX IF NOT EXISTS idx_missions_role ON public.missions(role_especifico);

-- RLS para missões
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active missions"
ON public.missions FOR SELECT TO authenticated
USING (ativo = true);

CREATE POLICY "Direction can manage missions"
ON public.missions FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'direcao'
  )
);

-- Tabela de campanhas
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'equipa',
  meta_total INTEGER NOT NULL CHECK (meta_total > 0),
  progresso_atual INTEGER DEFAULT 0,
  data_inicio DATE NOT NULL,
  data_fim DATE NOT NULL,
  ativo BOOLEAN DEFAULT true,
  recompensa TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para campanhas
CREATE INDEX IF NOT EXISTS idx_campaigns_ativo ON public.campaigns(ativo);
CREATE INDEX IF NOT EXISTS idx_campaigns_datas ON public.campaigns(data_inicio, data_fim);

-- RLS para campanhas
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active campaigns"
ON public.campaigns FOR SELECT TO authenticated
USING (ativo = true);

CREATE POLICY "Direction can manage campaigns"
ON public.campaigns FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'direcao'
  )
);

-- Triggers para atualizar updated_at
CREATE TRIGGER update_missions_updated_at
  BEFORE UPDATE ON public.missions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Dados de exemplo para missões
INSERT INTO public.missions (titulo, descricao, tipo, objetivo, progresso, recompensa, pontos, role_especifico) VALUES
('Primeiro Contrato do Mês', 'Regista o teu primeiro contrato do mês', 'contrato', 1, 0, 'Peça do Puzzle', 50, NULL),
('10 Contratos', 'Atinge 10 contratos este mês', 'contrato', 10, 0, 'Peça do Puzzle + 100 pts', 100, NULL),
('MGM Champion', 'Converte 5 contactos MGM', 'mgm', 5, 0, 'Peça Dourada', 150, NULL),
('B2B Master', 'Fecha 3 negócios B2B', 'b2b', 3, 0, 'Peça do Puzzle + Bónus', 200, 'kam');

-- Dados de exemplo para campanhas
INSERT INTO public.campaigns (nome, descricao, tipo, meta_total, progresso_atual, data_inicio, data_fim, recompensa) VALUES
('Desafio de Equipa - Janeiro', 'Meta de equipa: 500 contratos', 'equipa', 500, 0, '2025-01-01', '2025-01-31', 'Peça Dourada para todos'),
('Campanha Especial MGM', 'Maior número de conversões MGM', 'especial', 100, 0, '2025-01-15', '2025-02-15', 'Prémio Especial + Peças Douradas');