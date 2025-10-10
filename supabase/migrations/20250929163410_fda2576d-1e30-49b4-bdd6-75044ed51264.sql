-- Add missing gamification fields to b2b_activities
ALTER TABLE b2b_activities ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE b2b_activities ADD COLUMN IF NOT EXISTS completed_by UUID;
ALTER TABLE b2b_activities ADD COLUMN IF NOT EXISTS gamification_points INTEGER DEFAULT 0;

-- Create gamification_parameters table for configurable points
CREATE TABLE IF NOT EXISTS gamification_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parameter_key TEXT UNIQUE NOT NULL,
  parameter_value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID
);

-- Create gamification_log table to track all point awards
CREATE TABLE IF NOT EXISTS gamification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  activity_id UUID,
  points INTEGER NOT NULL,
  reason TEXT NOT NULL,
  activity_type TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create user_gamification_stats table for cached statistics
CREATE TABLE IF NOT EXISTS user_gamification_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  total_points INTEGER DEFAULT 0,
  activities_completed INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  best_streak INTEGER DEFAULT 0,
  puzzle_pieces_unlocked INTEGER DEFAULT 0,
  current_rank INTEGER,
  last_activity_completed TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default gamification parameters
INSERT INTO gamification_parameters (parameter_key, parameter_value, description) VALUES
('activity_points', '{"followup": 5, "recovery": 10, "pos_venda": 8, "default": 3}', 'Points awarded for completing different types of activities'),
('streak_bonus', '{"enabled": true, "bonus_per_day": 2, "max_bonus": 20}', 'Bonus points for consecutive days of activity completion'),
('puzzle_unlock_thresholds', '{"bronze": 50, "silver": 150, "gold": 300, "platinum": 500}', 'Point thresholds for unlocking puzzle pieces')
ON CONFLICT (parameter_key) DO NOTHING;

-- Enable RLS on new tables
ALTER TABLE gamification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_gamification_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE gamification_parameters ENABLE ROW LEVEL SECURITY;

-- RLS Policies for gamification_log
CREATE POLICY "Users can view own gamification log" ON gamification_log
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Coordination can view all gamification logs" ON gamification_log
FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao'))
);

CREATE POLICY "System can create gamification logs" ON gamification_log
FOR INSERT WITH CHECK (true);

-- RLS Policies for user_gamification_stats
CREATE POLICY "Users can view own stats" ON user_gamification_stats
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Coordination can view all stats" ON user_gamification_stats
FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao'))
);

CREATE POLICY "System can manage stats" ON user_gamification_stats
FOR ALL USING (true);

-- RLS Policies for gamification_parameters
CREATE POLICY "Everyone can read parameters" ON gamification_parameters
FOR SELECT USING (true);

CREATE POLICY "Direction can manage parameters" ON gamification_parameters
FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao')
);