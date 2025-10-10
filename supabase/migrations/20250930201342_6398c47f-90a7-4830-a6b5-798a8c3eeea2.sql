-- ============================================
-- PUZZLE MÁGICO KAM - SISTEMA COMPLETO (CORRIGIDO)
-- ============================================

-- 1) PUZZLE PIECES
CREATE TABLE IF NOT EXISTS public.puzzle_pieces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shape TEXT NOT NULL,
  color TEXT NOT NULL,
  label TEXT,
  position_x INTEGER,
  position_y INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_puzzle_pieces_user ON public.puzzle_pieces(user_id);

ALTER TABLE public.puzzle_pieces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own puzzle pieces" ON public.puzzle_pieces;
CREATE POLICY "Users can view own puzzle pieces"
  ON public.puzzle_pieces FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own puzzle pieces" ON public.puzzle_pieces;
CREATE POLICY "Users can insert own puzzle pieces"
  ON public.puzzle_pieces FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 2) MISSIONS
CREATE TABLE IF NOT EXISTS public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  segment TEXT NOT NULL,
  reward_eur NUMERIC NOT NULL DEFAULT 0,
  reward_points INTEGER NOT NULL DEFAULT 0,
  start_date DATE NOT NULL,
  end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_missions_segment ON public.missions(segment);
CREATE INDEX IF NOT EXISTS idx_missions_dates ON public.missions(start_date, end_date);

ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can view active missions" ON public.missions;
CREATE POLICY "Everyone can view active missions"
  ON public.missions FOR SELECT
  USING (start_date <= CURRENT_DATE AND (end_date IS NULL OR end_date >= CURRENT_DATE));

-- 3) MISSION ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.mission_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'assigned',
  progress NUMERIC DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(mission_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_mission_assignments_user ON public.mission_assignments(user_id, status);

ALTER TABLE public.mission_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own assignments" ON public.mission_assignments;
CREATE POLICY "Users can view own assignments"
  ON public.mission_assignments FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own assignments" ON public.mission_assignments;
CREATE POLICY "Users can update own assignments"
  ON public.mission_assignments FOR UPDATE
  USING (auth.uid() = user_id);

-- 4) MISSION EVENTS
CREATE TABLE IF NOT EXISTS public.mission_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.mission_assignments(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mission_events_assignment ON public.mission_events(assignment_id);

ALTER TABLE public.mission_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own mission events" ON public.mission_events;
CREATE POLICY "Users can view own mission events"
  ON public.mission_events FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.mission_assignments ma
    WHERE ma.id = assignment_id AND ma.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can create own mission events" ON public.mission_events;
CREATE POLICY "Users can create own mission events"
  ON public.mission_events FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.mission_assignments ma
    WHERE ma.id = assignment_id AND ma.user_id = auth.uid()
  ));

-- 5) CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  distribution TEXT NOT NULL DEFAULT 'proportional',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.campaigns(status);

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can view active campaigns" ON public.campaigns;
CREATE POLICY "Everyone can view active campaigns"
  ON public.campaigns FOR SELECT
  USING (status = 'active');

-- 6) CAMPAIGN TIERS
CREATE TABLE IF NOT EXISTS public.campaign_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  threshold INTEGER NOT NULL,
  reward_eur NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_tiers_campaign ON public.campaign_tiers(campaign_id);

ALTER TABLE public.campaign_tiers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can view campaign tiers" ON public.campaign_tiers;
CREATE POLICY "Everyone can view campaign tiers"
  ON public.campaign_tiers FOR SELECT
  USING (true);

-- 7) CAMPAIGN PARTICIPATION
CREATE TABLE IF NOT EXISTS public.campaign_participation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  progress_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(campaign_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_campaign_participation_user ON public.campaign_participation(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_participation_campaign ON public.campaign_participation(campaign_id);

ALTER TABLE public.campaign_participation ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own participation" ON public.campaign_participation;
CREATE POLICY "Users can view own participation"
  ON public.campaign_participation FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own participation" ON public.campaign_participation;
CREATE POLICY "Users can insert own participation"
  ON public.campaign_participation FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own participation" ON public.campaign_participation;
CREATE POLICY "Users can update own participation"
  ON public.campaign_participation FOR UPDATE
  USING (auth.uid() = user_id);

-- 8) SHARE PERCENT OVERRIDES
CREATE TABLE IF NOT EXISTS public.share_percent_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  percent NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, year, month)
);

CREATE INDEX IF NOT EXISTS idx_share_overrides_user ON public.share_percent_overrides(user_id, year, month);

ALTER TABLE public.share_percent_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own share overrides" ON public.share_percent_overrides;
CREATE POLICY "Users can view own share overrides"
  ON public.share_percent_overrides FOR SELECT
  USING (auth.uid() = user_id);

-- 9) FUNCTIONS
CREATE OR REPLACE FUNCTION public.calc_kam_commission(p_user UUID, p_year INTEGER, p_month INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contracts INTEGER;
  v_total NUMERIC := 0;
BEGIN
  SELECT COUNT(*) INTO v_contracts
  FROM contratos
  WHERE comercial_id = p_user 
    AND origem = 'b2c'
    AND EXTRACT(YEAR FROM created_at) = p_year
    AND EXTRACT(MONTH FROM created_at) = p_month;
  
  IF v_contracts >= 50 AND v_contracts <= 62 THEN
    v_total := v_contracts * 10;
  ELSIF v_contracts >= 63 AND v_contracts <= 75 THEN
    v_total := v_contracts * 12;
  ELSIF v_contracts >= 76 THEN
    v_total := v_contracts * 15;
  END IF;
  
  RETURN COALESCE(v_total, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.calc_kam_share_payout(p_user UUID, p_year INTEGER, p_month INTEGER)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contracts INTEGER;
  v_share_margin NUMERIC := 0;
  v_share_percent NUMERIC := 0;
BEGIN
  SELECT COUNT(*) INTO v_contracts
  FROM contratos
  WHERE comercial_id = p_user 
    AND origem = 'b2c'
    AND EXTRACT(YEAR FROM created_at) = p_year
    AND EXTRACT(MONTH FROM created_at) = p_month;
  
  IF v_contracts <= 63 THEN
    RETURN 0;
  END IF;
  
  v_share_margin := (v_contracts - 63) * 5;
  
  SELECT COALESCE(percent, 10) INTO v_share_percent
  FROM share_percent_overrides
  WHERE user_id = p_user AND year = p_year AND month = p_month;
  
  RETURN v_share_margin * (v_share_percent / 100);
END;
$$;

-- 10) TRIGGERS
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_puzzle_pieces_updated_at ON public.puzzle_pieces;
CREATE TRIGGER trigger_puzzle_pieces_updated_at 
  BEFORE UPDATE ON public.puzzle_pieces
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_mission_assignments_updated_at ON public.mission_assignments;
CREATE TRIGGER trigger_mission_assignments_updated_at 
  BEFORE UPDATE ON public.mission_assignments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_campaign_participation_updated_at ON public.campaign_participation;
CREATE TRIGGER trigger_campaign_participation_updated_at 
  BEFORE UPDATE ON public.campaign_participation
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 11) ENABLE REALTIME
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'puzzle_pieces'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.puzzle_pieces;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'mission_assignments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.mission_assignments;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'campaign_participation'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_participation;
  END IF;
END $$;