-- Tabela para histórico de alterações de gamificação
CREATE TABLE public.gamification_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  field TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabela para níveis de recompensa parametrizáveis
CREATE TABLE public.gamification_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level_name TEXT NOT NULL,
  min_points INTEGER NOT NULL,
  max_points INTEGER,
  level_order INTEGER NOT NULL,
  color TEXT DEFAULT '#gray',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Inserir níveis padrão
INSERT INTO public.gamification_levels (level_name, min_points, max_points, level_order, color) VALUES
  ('Bronze', 0, 99, 1, '#CD7F32'),
  ('Prata', 100, 249, 2, '#C0C0C0'),
  ('Ouro', 250, 499, 3, '#FFD700'),
  ('Platina', 500, NULL, 4, '#E5E4E2');

-- Enable RLS
ALTER TABLE public.gamification_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gamification_levels ENABLE ROW LEVEL SECURITY;

-- RLS Policies for gamification_history
CREATE POLICY "Direction can view history"
  ON public.gamification_history
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'direcao'
    )
  );

CREATE POLICY "System can insert history"
  ON public.gamification_history
  FOR INSERT
  WITH CHECK (true);

-- RLS Policies for gamification_levels
CREATE POLICY "Everyone can view levels"
  ON public.gamification_levels
  FOR SELECT
  USING (true);

CREATE POLICY "Direction can manage levels"
  ON public.gamification_levels
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'direcao'
    )
  );

-- Trigger to update updated_at on gamification_levels
CREATE TRIGGER update_gamification_levels_updated_at
  BEFORE UPDATE ON public.gamification_levels
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index for performance
CREATE INDEX idx_gamification_history_changed_at ON public.gamification_history(changed_at DESC);
CREATE INDEX idx_gamification_levels_order ON public.gamification_levels(level_order);