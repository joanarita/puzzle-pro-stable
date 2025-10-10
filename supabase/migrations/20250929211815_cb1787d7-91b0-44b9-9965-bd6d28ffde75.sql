-- Create B2B Alert Rules table
CREATE TABLE IF NOT EXISTS public.b2b_alert_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES public.lojas(id) ON DELETE CASCADE,
  rule_key TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  params JSONB DEFAULT '{}'::jsonb,
  severity TEXT DEFAULT 'warning',
  escalate_after_hours INTEGER,
  escalate_to TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT valid_severity CHECK (severity IN ('critical', 'warning', 'info')),
  CONSTRAINT valid_escalate_to CHECK (escalate_to IS NULL OR escalate_to IN ('coord', 'direction'))
);

-- Create B2B Alert Channels table
CREATE TABLE IF NOT EXISTS public.b2b_alert_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES public.lojas(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  params JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT valid_channel CHECK (channel IN ('in_app', 'telegram', 'email', 'sms'))
);

-- Create B2B Telegram Bots table
CREATE TABLE IF NOT EXISTS public.b2b_telegram_bots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES public.lojas(id) ON DELETE CASCADE,
  bot_name TEXT NOT NULL,
  bot_token TEXT NOT NULL,
  group_chat_id TEXT,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create B2B Service Calendar table
CREATE TABLE IF NOT EXISTS public.b2b_service_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID REFERENCES public.lojas(id) ON DELETE CASCADE,
  timezone TEXT DEFAULT 'Europe/Lisbon',
  business_hours JSONB DEFAULT '{}'::jsonb,
  quiet_hours JSONB DEFAULT '{}'::jsonb,
  holidays JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create B2B Alert Templates table
CREATE TABLE IF NOT EXISTS public.b2b_alert_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_key TEXT NOT NULL,
  channel TEXT NOT NULL,
  template_subject TEXT,
  template_body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(rule_key, channel)
);

-- Create B2B Alert Overrides (personal preferences) table
CREATE TABLE IF NOT EXISTS public.b2b_alert_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  dnd JSONB DEFAULT '{}'::jsonb,
  channel_prefs JSONB DEFAULT '{}'::jsonb,
  snooze_until TIMESTAMPTZ,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- Create B2B Alert Events (audit) table
CREATE TABLE IF NOT EXISTS public.b2b_alert_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_key TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  severity TEXT DEFAULT 'warning',
  fired_at TIMESTAMPTZ DEFAULT now(),
  delivered JSONB DEFAULT '{}'::jsonb,
  dedupe_key TEXT,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create B2B Alert Digest table
CREATE TABLE IF NOT EXISTS public.b2b_alert_digest (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope TEXT NOT NULL,
  cadence TEXT NOT NULL,
  schedule JSONB DEFAULT '{}'::jsonb,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT valid_scope CHECK (scope IN ('kam', 'coord')),
  CONSTRAINT valid_cadence CHECK (cadence IN ('daily', 'weekly'))
);

-- Enable RLS on all tables
ALTER TABLE public.b2b_alert_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_telegram_bots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_service_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alert_digest ENABLE ROW LEVEL SECURITY;

-- RLS Policies for b2b_alert_rules
CREATE POLICY "Coordination can manage alert rules"
ON public.b2b_alert_rules
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

-- RLS Policies for b2b_alert_channels
CREATE POLICY "Coordination can manage alert channels"
ON public.b2b_alert_channels
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

-- RLS Policies for b2b_telegram_bots
CREATE POLICY "Coordination can manage telegram bots"
ON public.b2b_telegram_bots
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

-- RLS Policies for b2b_service_calendar
CREATE POLICY "Coordination can manage service calendar"
ON public.b2b_service_calendar
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

-- RLS Policies for b2b_alert_templates
CREATE POLICY "Coordination can manage alert templates"
ON public.b2b_alert_templates
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "KAM can read alert templates"
ON public.b2b_alert_templates
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role = 'kam'
));

-- RLS Policies for b2b_alert_overrides
CREATE POLICY "Users can manage own overrides"
ON public.b2b_alert_overrides
FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Coordination can view all overrides"
ON public.b2b_alert_overrides
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

-- RLS Policies for b2b_alert_events
CREATE POLICY "System can create alert events"
ON public.b2b_alert_events
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Coordination can view all alert events"
ON public.b2b_alert_events
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "KAM can view own alert events"
ON public.b2b_alert_events
FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM b2b_contratos c
  WHERE (c.id = entity_id AND c.id_kam = auth.uid())
  OR EXISTS (
    SELECT 1 FROM b2b_parceiros p
    WHERE p.id = entity_id AND p.owner_kam_id = auth.uid()
  )
));

-- RLS Policies for b2b_alert_digest
CREATE POLICY "Coordination can manage alert digest"
ON public.b2b_alert_digest
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
))
WITH CHECK (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
  AND role IN ('coordenacao', 'direcao')
));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_alert_rules_store ON public.b2b_alert_rules(store_id);
CREATE INDEX IF NOT EXISTS idx_alert_rules_key ON public.b2b_alert_rules(rule_key);
CREATE INDEX IF NOT EXISTS idx_alert_events_dedupe ON public.b2b_alert_events(dedupe_key);
CREATE INDEX IF NOT EXISTS idx_alert_events_fired ON public.b2b_alert_events(fired_at);
CREATE INDEX IF NOT EXISTS idx_alert_overrides_user ON public.b2b_alert_overrides(user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_alert_tables_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_alert_rules_timestamp
BEFORE UPDATE ON public.b2b_alert_rules
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();

CREATE TRIGGER update_alert_channels_timestamp
BEFORE UPDATE ON public.b2b_alert_channels
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();

CREATE TRIGGER update_telegram_bots_timestamp
BEFORE UPDATE ON public.b2b_telegram_bots
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();

CREATE TRIGGER update_service_calendar_timestamp
BEFORE UPDATE ON public.b2b_service_calendar
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();

CREATE TRIGGER update_alert_templates_timestamp
BEFORE UPDATE ON public.b2b_alert_templates
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();

CREATE TRIGGER update_alert_overrides_timestamp
BEFORE UPDATE ON public.b2b_alert_overrides
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();

CREATE TRIGGER update_alert_digest_timestamp
BEFORE UPDATE ON public.b2b_alert_digest
FOR EACH ROW EXECUTE FUNCTION update_alert_tables_timestamp();