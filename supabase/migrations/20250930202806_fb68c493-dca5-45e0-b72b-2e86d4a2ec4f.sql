-- ============================================
-- PUZZLE MÁGICO KAM - REESTRUTURAÇÃO COMPLETA
-- ============================================

-- 1) PUZZLE PIECES (com piece_number)
DROP TABLE IF EXISTS public.puzzle_pieces CASCADE;
CREATE TABLE public.puzzle_pieces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  piece_number INTEGER NOT NULL CHECK (piece_number >= 1 AND piece_number <= 36),
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT NOT NULL,
  source_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, piece_number)
);

CREATE INDEX idx_puzzle_pieces_user ON public.puzzle_pieces(user_id);
CREATE INDEX idx_puzzle_pieces_unlocked ON public.puzzle_pieces(unlocked_at DESC);

ALTER TABLE public.puzzle_pieces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own pieces" ON public.puzzle_pieces FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own pieces" ON public.puzzle_pieces FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 2) MISSIONS
DROP TABLE IF EXISTS public.missions CASCADE;
CREATE TABLE public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('B2C', 'B2B', 'Both')),
  reward_eur NUMERIC NOT NULL DEFAULT 0,
  reward_points INTEGER NOT NULL DEFAULT 0,
  requirements JSONB DEFAULT '{}',
  start_date DATE NOT NULL,
  end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID
);

CREATE INDEX idx_missions_segment ON public.missions(segment);
CREATE INDEX idx_missions_dates ON public.missions(start_date, end_date);

ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active missions viewable" ON public.missions FOR SELECT
  USING (start_date <= CURRENT_DATE AND (end_date IS NULL OR end_date >= CURRENT_DATE));

-- 3) MISSION ASSIGNMENTS
DROP TABLE IF EXISTS public.mission_assignments CASCADE;
CREATE TABLE public.mission_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'submitted', 'approved', 'rejected')),
  progress_data JSONB DEFAULT '{}',
  submitted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  approved_by UUID,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(mission_id, user_id)
);

CREATE INDEX idx_mission_assignments_user_status ON public.mission_assignments(user_id, status);

ALTER TABLE public.mission_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own assignments" ON public.mission_assignments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own assignments" ON public.mission_assignments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Coordination manages assignments" ON public.mission_assignments FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')));

-- 4) MISSION HISTORY
DROP TABLE IF EXISTS public.mission_history CASCADE;
CREATE TABLE public.mission_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mission_id UUID NOT NULL,
  mission_title TEXT NOT NULL,
  mission_type TEXT NOT NULL,
  segment TEXT NOT NULL,
  reward_eur NUMERIC NOT NULL,
  reward_points INTEGER NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_mission_history_user ON public.mission_history(user_id, completed_at DESC);

ALTER TABLE public.mission_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own history" ON public.mission_history FOR SELECT USING (auth.uid() = user_id);

-- 5) CAMPAIGNS
DROP TABLE IF EXISTS public.campaigns CASCADE;
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  target_total INTEGER NOT NULL,
  reward_total_eur NUMERIC NOT NULL,
  distribution TEXT NOT NULL DEFAULT 'proportional' CHECK (distribution IN ('proportional', 'flat', 'tiered')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID
);

CREATE INDEX idx_campaigns_status ON public.campaigns(status);

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active campaigns viewable" ON public.campaigns FOR SELECT USING (status = 'active');

-- 6) CAMPAIGN PARTICIPATION
DROP TABLE IF EXISTS public.campaign_participation CASCADE;
CREATE TABLE public.campaign_participation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contribution_count INTEGER NOT NULL DEFAULT 0,
  estimated_reward_eur NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(campaign_id, user_id)
);

CREATE INDEX idx_campaign_participation_user ON public.campaign_participation(user_id);

ALTER TABLE public.campaign_participation ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own participation" ON public.campaign_participation FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users manage own participation" ON public.campaign_participation FOR ALL USING (auth.uid() = user_id);

-- 7) COMMISSION TIERS KAM (gate_start = 50)
DROP TABLE IF EXISTS public.commission_tiers_kam CASCADE;
CREATE TABLE public.commission_tiers_kam (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier_name TEXT NOT NULL,
  min_contracts INTEGER NOT NULL,
  max_contracts INTEGER,
  rate_per_contract_eur NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.commission_tiers_kam (tier_name, min_contracts, max_contracts, rate_per_contract_eur) VALUES
  ('Nenhum', 0, 49, 0),
  ('Bronze', 50, 62, 10),
  ('Prata', 63, 75, 12),
  ('Ouro', 76, NULL, 15);

ALTER TABLE public.commission_tiers_kam ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone views commission tiers" ON public.commission_tiers_kam FOR SELECT USING (true);

-- 8) SHARE MODEL SETTINGS
DROP TABLE IF EXISTS public.share_model_kam CASCADE;
CREATE TABLE public.share_model_kam (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  threshold_start INTEGER NOT NULL DEFAULT 63,
  margin_tier1_max INTEGER NOT NULL DEFAULT 103,
  margin_tier1_eur NUMERIC NOT NULL DEFAULT 40,
  margin_tier2_eur NUMERIC NOT NULL DEFAULT 50,
  base_percentage NUMERIC NOT NULL DEFAULT 25,
  max_percentage NUMERIC NOT NULL DEFAULT 35,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.share_model_kam (id) VALUES (gen_random_uuid());

ALTER TABLE public.share_model_kam ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone views share model" ON public.share_model_kam FOR SELECT USING (true);

-- 9) SHARE PERCENT OVERRIDES
DROP TABLE IF EXISTS public.share_percent_overrides CASCADE;
CREATE TABLE public.share_percent_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  percent NUMERIC NOT NULL CHECK (percent >= 25 AND percent <= 35),
  reason TEXT,
  approved_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, year, month)
);

CREATE INDEX idx_share_overrides_user_period ON public.share_percent_overrides(user_id, year, month);

ALTER TABLE public.share_percent_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own overrides" ON public.share_percent_overrides FOR SELECT USING (auth.uid() = user_id);

-- 10) VIEW: Campaign Stats
CREATE OR REPLACE VIEW public.v_campaign_stats AS
SELECT 
  cp.id,
  cp.campaign_id,
  cp.user_id,
  cp.contribution_count,
  c.target_total,
  c.reward_total_eur,
  c.distribution,
  COALESCE(
    (SELECT SUM(contribution_count) FROM campaign_participation WHERE campaign_id = cp.campaign_id),
    0
  ) as campaign_total_contributions,
  CASE WHEN cp.contribution_count > 0 THEN
    (cp.contribution_count::NUMERIC / NULLIF(
      (SELECT SUM(contribution_count) FROM campaign_participation WHERE campaign_id = cp.campaign_id), 
      0
    )) * 100
  ELSE 0 END as contribution_percentage,
  CASE c.distribution
    WHEN 'proportional' THEN 
      (cp.contribution_count::NUMERIC / NULLIF(
        (SELECT SUM(contribution_count) FROM campaign_participation WHERE campaign_id = cp.campaign_id),
        0
      )) * c.reward_total_eur
    WHEN 'flat' THEN c.reward_total_eur / NULLIF(
      (SELECT COUNT(*) FROM campaign_participation WHERE campaign_id = cp.campaign_id),
      0
    )
    ELSE 0
  END as calculated_reward_eur
FROM campaign_participation cp
JOIN campaigns c ON c.id = cp.campaign_id;

-- 11) FUNCTIONS

CREATE OR REPLACE FUNCTION public.calc_kam_commission_v2(p_user UUID, p_year INTEGER, p_month INTEGER)
RETURNS TABLE(
  contracts INTEGER,
  tier_name TEXT,
  rate_eur NUMERIC,
  total_eur NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contracts INTEGER;
  v_tier RECORD;
BEGIN
  SELECT COUNT(*) INTO v_contracts
  FROM contratos
  WHERE comercial_id = p_user 
    AND origem = 'b2c'
    AND EXTRACT(YEAR FROM created_at) = p_year
    AND EXTRACT(MONTH FROM created_at) = p_month;
  
  SELECT * INTO v_tier
  FROM commission_tiers_kam
  WHERE v_contracts >= min_contracts
    AND (max_contracts IS NULL OR v_contracts <= max_contracts)
  ORDER BY min_contracts DESC
  LIMIT 1;
  
  RETURN QUERY SELECT 
    v_contracts,
    COALESCE(v_tier.tier_name, 'Nenhum'),
    COALESCE(v_tier.rate_per_contract_eur, 0),
    COALESCE(v_contracts * v_tier.rate_per_contract_eur, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.calc_kam_share_v2(p_user UUID, p_year INTEGER, p_month INTEGER)
RETURNS TABLE(
  contracts INTEGER,
  eligible BOOLEAN,
  margin_eur NUMERIC,
  share_pct NUMERIC,
  payout_eur NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contracts INTEGER;
  v_settings RECORD;
  v_margin NUMERIC := 0;
  v_share_pct NUMERIC;
  v_tier1_contracts INTEGER;
BEGIN
  SELECT * INTO v_settings FROM share_model_kam LIMIT 1;
  
  SELECT COUNT(*) INTO v_contracts
  FROM contratos
  WHERE comercial_id = p_user 
    AND origem = 'b2c'
    AND EXTRACT(YEAR FROM created_at) = p_year
    AND EXTRACT(MONTH FROM created_at) = p_month;
  
  IF v_contracts < v_settings.threshold_start THEN
    RETURN QUERY SELECT v_contracts, false, 0::NUMERIC, 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;
  
  IF v_contracts <= v_settings.margin_tier1_max THEN
    v_margin := (v_contracts - v_settings.threshold_start) * v_settings.margin_tier1_eur;
  ELSE
    v_tier1_contracts := v_settings.margin_tier1_max - v_settings.threshold_start;
    v_margin := (v_tier1_contracts * v_settings.margin_tier1_eur) + 
                ((v_contracts - v_settings.margin_tier1_max) * v_settings.margin_tier2_eur);
  END IF;
  
  SELECT percent INTO v_share_pct
  FROM share_percent_overrides
  WHERE user_id = p_user AND year = p_year AND month = p_month;
  
  IF v_share_pct IS NULL THEN
    v_share_pct := v_settings.base_percentage;
  END IF;
  
  RETURN QUERY SELECT 
    v_contracts,
    true,
    v_margin,
    v_share_pct,
    v_margin * (v_share_pct / 100);
END;
$$;

CREATE OR REPLACE FUNCTION public.unlock_puzzle_piece(
  p_user_id UUID,
  p_source TEXT,
  p_source_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next_piece INTEGER;
  v_piece_id UUID;
BEGIN
  SELECT COALESCE(MIN(n), 37) INTO v_next_piece
  FROM generate_series(1, 36) n
  WHERE NOT EXISTS (
    SELECT 1 FROM puzzle_pieces WHERE user_id = p_user_id AND piece_number = n
  );
  
  IF v_next_piece > 36 THEN
    RETURN NULL;
  END IF;
  
  INSERT INTO puzzle_pieces (user_id, piece_number, source, source_id)
  VALUES (p_user_id, v_next_piece, p_source, p_source_id)
  RETURNING id INTO v_piece_id;
  
  RETURN v_piece_id;
END;
$$;

-- 12) TRIGGERS

CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_mission_assignments_timestamp ON public.mission_assignments;
CREATE TRIGGER trg_mission_assignments_timestamp BEFORE UPDATE ON public.mission_assignments
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

DROP TRIGGER IF EXISTS trg_campaign_participation_timestamp ON public.campaign_participation;
CREATE TRIGGER trg_campaign_participation_timestamp BEFORE UPDATE ON public.campaign_participation
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

CREATE OR REPLACE FUNCTION public.trg_mission_approved()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    PERFORM unlock_puzzle_piece(NEW.user_id, 'mission', NEW.mission_id);
    
    INSERT INTO mission_history (user_id, mission_id, mission_title, mission_type, segment, reward_eur, reward_points)
    SELECT NEW.user_id, m.id, m.title, m.type, m.segment, m.reward_eur, m.reward_points
    FROM missions m WHERE m.id = NEW.mission_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_on_mission_approved ON public.mission_assignments;
CREATE TRIGGER trg_on_mission_approved AFTER UPDATE ON public.mission_assignments
  FOR EACH ROW EXECUTE FUNCTION public.trg_mission_approved();

-- 13) REALTIME SETUP
ALTER PUBLICATION supabase_realtime ADD TABLE public.puzzle_pieces;
ALTER PUBLICATION supabase_realtime ADD TABLE public.mission_assignments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_participation;