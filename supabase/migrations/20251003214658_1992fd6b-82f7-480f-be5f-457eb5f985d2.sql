-- ===========================================
-- RLS Policies for missoes_estrategicas
-- ===========================================

-- Enable RLS
ALTER TABLE missoes_estrategicas ENABLE ROW LEVEL SECURITY;

-- Everyone can read active missions
CREATE POLICY "Everyone can read missions"
  ON missoes_estrategicas
  FOR SELECT
  USING (true);

-- Only direction can manage missions
CREATE POLICY "Direction can manage missions"
  ON missoes_estrategicas
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'direcao'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'direcao'
    )
  );

-- ===========================================
-- RLS Policies for campanhas
-- ===========================================

-- Enable RLS
ALTER TABLE campanhas ENABLE ROW LEVEL SECURITY;

-- Everyone can read active campaigns
CREATE POLICY "Everyone can read campaigns"
  ON campanhas
  FOR SELECT
  USING (true);

-- Only direction can manage campaigns
CREATE POLICY "Direction can manage campaigns"
  ON campanhas
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'direcao'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'direcao'
    )
  );