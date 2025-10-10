-- Create puzzles table for Direction puzzle management
CREATE TABLE IF NOT EXISTS public.puzzles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  periodo_inicio DATE NOT NULL,
  periodo_fim DATE NOT NULL,
  num_pecas INTEGER NOT NULL DEFAULT 20,
  imagem_final_url TEXT,
  pecas_especiais JSONB DEFAULT '[]'::jsonb,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create index for active puzzles
CREATE INDEX idx_puzzles_ativo ON public.puzzles(ativo);
CREATE INDEX idx_puzzles_periodo ON public.puzzles(periodo_inicio, periodo_fim);

-- Enable RLS
ALTER TABLE public.puzzles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Everyone can view active puzzles"
  ON public.puzzles FOR SELECT
  USING (ativo = true OR auth.role() = 'authenticated');

CREATE POLICY "Direction can manage puzzles"
  ON public.puzzles FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'direcao'
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_puzzles_updated_at
  BEFORE UPDATE ON public.puzzles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert example puzzle
INSERT INTO public.puzzles (nome, periodo_inicio, periodo_fim, num_pecas, ativo, pecas_especiais)
VALUES (
  'Puzzle Primavera 2025',
  '2025-03-01',
  '2025-05-31',
  20,
  true,
  '[{"tipo": "dourada", "quantidade": 3, "descricao": "Peças especiais para top performers"}]'::jsonb
) ON CONFLICT DO NOTHING;