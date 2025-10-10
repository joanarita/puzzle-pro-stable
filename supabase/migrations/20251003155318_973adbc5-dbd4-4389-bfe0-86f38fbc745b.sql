-- Create monthly reports table
CREATE TABLE IF NOT EXISTS public.relatorios_mensais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  periodo DATE NOT NULL, -- First day of the month
  tipo TEXT NOT NULL CHECK (tipo IN ('coordenacao', 'direcao')),
  loja_id UUID REFERENCES public.lojas(id),
  file_url_pdf TEXT,
  file_url_excel TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  generated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  sent_at TIMESTAMP WITH TIME ZONE,
  recipients JSONB DEFAULT '[]'::jsonb,
  UNIQUE(periodo, tipo, loja_id)
);

-- Enable RLS
ALTER TABLE public.relatorios_mensais ENABLE ROW LEVEL SECURITY;

-- Coordination can view reports for their stores
CREATE POLICY "Coordination can view own store reports"
ON public.relatorios_mensais
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'coordenacao'
  )
);

-- Direction can view all reports
CREATE POLICY "Direction can view all reports"
ON public.relatorios_mensais
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role = 'direcao'
  )
);

-- System can create reports
CREATE POLICY "System can create reports"
ON public.relatorios_mensais
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Create storage bucket for reports (if not exists)
INSERT INTO storage.buckets (id, name, public)
VALUES ('relatorios', 'relatorios', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for reports bucket
CREATE POLICY "Coordination can view own reports"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'relatorios' AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role IN ('coordenacao', 'direcao')
  )
);

CREATE POLICY "System can upload reports"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'relatorios'
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_relatorios_periodo ON public.relatorios_mensais(periodo DESC);
CREATE INDEX IF NOT EXISTS idx_relatorios_tipo ON public.relatorios_mensais(tipo);