-- Create contratos table for test data and commission tracking
CREATE TABLE IF NOT EXISTS public.contratos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contratos INTEGER NOT NULL DEFAULT 0,
  valor NUMERIC NOT NULL DEFAULT 0,
  is_test BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_contratos_user_id ON public.contratos(user_id);
CREATE INDEX IF NOT EXISTS idx_contratos_is_test ON public.contratos(is_test);
CREATE INDEX IF NOT EXISTS idx_contratos_created_at ON public.contratos(created_at);

-- Enable RLS
ALTER TABLE public.contratos ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own contratos"
  ON public.contratos FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contratos"
  ON public.contratos FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own contratos"
  ON public.contratos FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own contratos"
  ON public.contratos FOR DELETE
  USING (auth.uid() = user_id);

-- Coordination and Direction can view all
CREATE POLICY "Coordination can view all contratos"
  ON public.contratos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('coordenacao', 'direcao')
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_contratos_updated_at
  BEFORE UPDATE ON public.contratos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();