-- =====================================================
-- PUZZLE MÁGICO - FIX E COMPLETAR ESTRUTURA
-- =====================================================

-- 1. AJUSTAR TABELA MISSIONS (se já existir)
DO $$ 
BEGIN
  -- Adicionar colunas que possam estar em falta
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='missions' AND column_name='recompensa_eur') THEN
    ALTER TABLE public.missions ADD COLUMN recompensa_eur NUMERIC(10,2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='missions' AND column_name='recompensa_pontos') THEN
    ALTER TABLE public.missions ADD COLUMN recompensa_pontos INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='missions' AND column_name='tipo') THEN
    ALTER TABLE public.missions ADD COLUMN tipo TEXT DEFAULT 'special';
  END IF;
END $$;

-- 2. HISTÓRICO DE MISSÕES
CREATE TABLE IF NOT EXISTS public.mission_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  recompensa_recebida NUMERIC(10,2),
  pontos_recebidos INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, mission_id)
);

-- 3. AJUSTAR CAMPANHAS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='campaigns' AND column_name='target_contratos') THEN
    ALTER TABLE public.campaigns ADD COLUMN target_contratos INTEGER DEFAULT 100;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='campaigns' AND column_name='premio_total') THEN
    ALTER TABLE public.campaigns ADD COLUMN premio_total NUMERIC(10,2) DEFAULT 1000;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='campaigns' AND column_name='participacao_minima') THEN
    ALTER TABLE public.campaigns ADD COLUMN participacao_minima INTEGER DEFAULT 5;
  END IF;
END $$;

-- 4. PARTICIPAÇÃO EM CAMPANHAS
CREATE TABLE IF NOT EXISTS public.campaign_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  contratos_contribuidos INTEGER DEFAULT 0,
  premio_estimado NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, campaign_id)
);

-- 5. CONTRATOS COMERCIAIS (para comissões)
CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL DEFAULT 'b2c' CHECK (tipo IN ('b2c', 'b2b')),
  valor NUMERIC(10,2),
  data_assinatura DATE NOT NULL DEFAULT CURRENT_DATE,
  mes_referencia INTEGER NOT NULL,
  ano_referencia INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- =====================================================
-- ÍNDICES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_mission_history_user_id ON public.mission_history(user_id);
CREATE INDEX IF NOT EXISTS idx_mission_history_completed_at ON public.mission_history(completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaign_participations_user_id ON public.campaign_participations(user_id);
CREATE INDEX IF NOT EXISTS idx_puzzle_pieces_user_id ON public.puzzle_pieces(user_id);
CREATE INDEX IF NOT EXISTS idx_contracts_user_date ON public.contracts(user_id, ano_referencia DESC, mes_referencia DESC);

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Mission History
ALTER TABLE public.mission_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utilizadores veem o seu histórico" ON public.mission_history;
CREATE POLICY "Utilizadores veem o seu histórico"
  ON public.mission_history FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores podem inserir o seu histórico" ON public.mission_history;
CREATE POLICY "Utilizadores podem inserir o seu histórico"
  ON public.mission_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Campaign Participations
ALTER TABLE public.campaign_participations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utilizadores veem suas participações" ON public.campaign_participations;
CREATE POLICY "Utilizadores veem suas participações"
  ON public.campaign_participations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores podem inserir participação" ON public.campaign_participations;
CREATE POLICY "Utilizadores podem inserir participação"
  ON public.campaign_participations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores podem atualizar participação" ON public.campaign_participations;
CREATE POLICY "Utilizadores podem atualizar participação"
  ON public.campaign_participations FOR UPDATE
  USING (auth.uid() = user_id);

-- Contracts
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utilizadores veem seus contratos" ON public.contracts;
CREATE POLICY "Utilizadores veem seus contratos"
  ON public.contracts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Utilizadores podem inserir contratos" ON public.contracts;
CREATE POLICY "Utilizadores podem inserir contratos"
  ON public.contracts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- FUNÇÃO DE COMISSÃO
-- =====================================================
CREATE OR REPLACE FUNCTION public.calcular_comissao_comercial(
  p_num_contratos INTEGER
)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_comissao NUMERIC := 0;
BEGIN
  IF p_num_contratos < 55 THEN
    RETURN 0;
  ELSIF p_num_contratos >= 55 AND p_num_contratos <= 74 THEN
    -- Patamar 1: 1€ por contrato (retroativo)
    v_comissao := p_num_contratos * 1;
  ELSIF p_num_contratos >= 75 AND p_num_contratos <= 89 THEN
    -- Patamar 2: 5€ por contrato (retroativo)
    v_comissao := p_num_contratos * 5;
  ELSIF p_num_contratos >= 90 THEN
    -- Patamar 3: cálculo especial
    -- 64 contratos × 1€ + 19 contratos × 5€ + resto × 7.5€
    v_comissao := (64 * 1) + (19 * 5) + ((p_num_contratos - 83) * 7.5);
  END IF;
  
  RETURN v_comissao;
END;
$$;