-- PARTE 1: APENAS TABELAS E DADOS

-- 1. CONTRACTS LOG
CREATE TABLE IF NOT EXISTS public.contracts_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  happened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  segment TEXT NOT NULL CHECK (segment IN ('b2c', 'b2b')),
  is_test BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. COMMISSION SETTINGS
CREATE TABLE IF NOT EXISTS public.commission_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier_name TEXT NOT NULL UNIQUE,
  min_contracts INT NOT NULL,
  max_contracts INT,
  rate_eur NUMERIC NOT NULL,
  gate_comercial INT NOT NULL DEFAULT 55,
  gate_kam INT NOT NULL DEFAULT 50,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.commission_settings (tier_name, min_contracts, max_contracts, rate_eur)
VALUES ('Tier 1', 55, 64, 1) ON CONFLICT (tier_name) DO NOTHING;
INSERT INTO public.commission_settings (tier_name, min_contracts, max_contracts, rate_eur)
VALUES ('Tier 2', 65, 84, 5) ON CONFLICT (tier_name) DO NOTHING;
INSERT INTO public.commission_settings (tier_name, min_contracts, max_contracts, rate_eur)
VALUES ('Tier 3', 85, 104, 7.5) ON CONFLICT (tier_name) DO NOTHING;
INSERT INTO public.commission_settings (tier_name, min_contracts, max_contracts, rate_eur)
VALUES ('Tier 4', 105, 154, 10) ON CONFLICT (tier_name) DO NOTHING;
INSERT INTO public.commission_settings (tier_name, min_contracts, max_contracts, rate_eur)
VALUES ('Tier 5', 155, NULL, 15) ON CONFLICT (tier_name) DO NOTHING;

-- 3. SHARE SETTINGS
CREATE TABLE IF NOT EXISTS public.share_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true,
  margin_threshold_1 INT NOT NULL DEFAULT 64,
  margin_threshold_2 INT NOT NULL DEFAULT 104,
  margin_rate_1_eur NUMERIC NOT NULL DEFAULT 40,
  margin_rate_2_eur NUMERIC NOT NULL DEFAULT 50,
  base_percent NUMERIC NOT NULL DEFAULT 25,
  max_percent NUMERIC NOT NULL DEFAULT 35,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT single_row CHECK (id = true)
);
INSERT INTO public.share_settings (id) VALUES (true) ON CONFLICT DO NOTHING;

-- 4. USER SHARE STATUS
CREATE TABLE IF NOT EXISTS public.user_share_status (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  unlocked BOOLEAN NOT NULL DEFAULT false,
  extra_percent NUMERIC NOT NULL DEFAULT 0 CHECK (extra_percent >= 0 AND extra_percent <= 10),
  unlocked_by UUID REFERENCES auth.users(id),
  unlocked_at TIMESTAMPTZ,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. MISSIONS
CREATE TABLE IF NOT EXISTS public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  scope TEXT NOT NULL CHECK (scope IN ('individual', 'team')),
  segment TEXT NOT NULL CHECK (segment IN ('b2c', 'b2b', 'both')),
  tiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('monetary', 'other')),
  reward_value TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  active BOOLEAN NOT NULL DEFAULT true
);

-- 6. MISSION ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.mission_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  result JSONB,
  validated_by UUID REFERENCES auth.users(id),
  validated_at TIMESTAMPTZ,
  UNIQUE(mission_id, user_id)
);

-- 7. CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  scope TEXT NOT NULL CHECK (scope IN ('individual', 'team')),
  segment TEXT NOT NULL CHECK (segment IN ('b2c', 'b2b', 'both')),
  tiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('monetary', 'other')),
  reward_value TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  active BOOLEAN NOT NULL DEFAULT true
);

-- 8. CAMPAIGN ASSIGNMENTS
CREATE TABLE IF NOT EXISTS public.campaign_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  result JSONB,
  validated_by UUID REFERENCES auth.users(id),
  validated_at TIMESTAMPTZ,
  UNIQUE(campaign_id, user_id)
);

-- 9. PUZZLE PROGRESS
CREATE TABLE IF NOT EXISTS public.puzzle_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  piece_number INT NOT NULL CHECK (piece_number BETWEEN 1 AND 20),
  source TEXT NOT NULL CHECK (source IN ('commission', 'mission', 'campaign')),
  source_id UUID,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, piece_number)
);

-- RLS
ALTER TABLE public.contracts_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_share_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puzzle_progress ENABLE ROW LEVEL SECURITY;

-- CRIAR ÍNDICES
CREATE INDEX IF NOT EXISTS idx_contracts_log_user_month ON contracts_log(user_id, happened_at);
CREATE INDEX IF NOT EXISTS idx_puzzle_progress_user ON puzzle_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_mission_assignments_user ON mission_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_assignments_user ON campaign_assignments(user_id);