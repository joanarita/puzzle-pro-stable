-- First add missing columns if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'origem') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN origem TEXT DEFAULT 'direto';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'estado') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN estado TEXT DEFAULT 'nao_contactado';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'pai_contacto_id') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN pai_contacto_id UUID;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'email') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN email TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'observacoes') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN observacoes TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'data_conversao') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN data_conversao TIMESTAMP WITH TIME ZONE;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rede_mgm' AND column_name = 'contrato_gerado_id') THEN
    ALTER TABLE public.rede_mgm ADD COLUMN contrato_gerado_id UUID;
  END IF;
END $$;

-- Drop existing constraints temporarily
ALTER TABLE public.rede_mgm DROP CONSTRAINT IF EXISTS rede_mgm_origem_check;
ALTER TABLE public.rede_mgm DROP CONSTRAINT IF EXISTS rede_mgm_estado_check;

-- Fix existing data - replace empty strings and NULL with valid defaults
UPDATE public.rede_mgm
SET estado = 'nao_contactado'
WHERE estado IS NULL 
   OR trim(estado) = ''
   OR estado NOT IN ('nao_contactado', 'em_contacto', 'convertido', 'sem_interesse');

UPDATE public.rede_mgm
SET origem = 'direto'
WHERE origem IS NULL 
   OR trim(origem) = ''
   OR origem NOT IN ('direto', 'mgm', 'social', 'contrato');

-- Make sure columns are NOT NULL
ALTER TABLE public.rede_mgm ALTER COLUMN origem SET NOT NULL;
ALTER TABLE public.rede_mgm ALTER COLUMN origem SET DEFAULT 'direto';
ALTER TABLE public.rede_mgm ALTER COLUMN estado SET DEFAULT 'nao_contactado';

-- Now add the check constraints
ALTER TABLE public.rede_mgm 
ADD CONSTRAINT rede_mgm_origem_check 
CHECK (origem IN ('direto', 'mgm', 'social', 'contrato'));

ALTER TABLE public.rede_mgm 
ADD CONSTRAINT rede_mgm_estado_check 
CHECK (estado IN ('nao_contactado', 'em_contacto', 'convertido', 'sem_interesse'));

-- Add foreign key for pai_contacto_id if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'rede_mgm_pai_contacto_id_fkey'
  ) THEN
    ALTER TABLE public.rede_mgm
    ADD CONSTRAINT rede_mgm_pai_contacto_id_fkey
    FOREIGN KEY (pai_contacto_id) REFERENCES public.rede_mgm(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Enable RLS
ALTER TABLE public.rede_mgm ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies
DROP POLICY IF EXISTS "Users can view own MGM network" ON public.rede_mgm;
DROP POLICY IF EXISTS "Users can insert own MGM contacts" ON public.rede_mgm;
DROP POLICY IF EXISTS "Users can update own MGM contacts" ON public.rede_mgm;
DROP POLICY IF EXISTS "Users can delete own MGM contacts" ON public.rede_mgm;
DROP POLICY IF EXISTS "Coordination can view all MGM networks" ON public.rede_mgm;
DROP POLICY IF EXISTS "Coordination can manage all MGM networks" ON public.rede_mgm;

CREATE POLICY "Users can view own MGM network"
ON public.rede_mgm FOR SELECT
USING (comercial_id = auth.uid());

CREATE POLICY "Users can insert own MGM contacts"
ON public.rede_mgm FOR INSERT
WITH CHECK (comercial_id = auth.uid());

CREATE POLICY "Users can update own MGM contacts"
ON public.rede_mgm FOR UPDATE
USING (comercial_id = auth.uid());

CREATE POLICY "Users can delete own MGM contacts"
ON public.rede_mgm FOR DELETE
USING (comercial_id = auth.uid());

CREATE POLICY "Coordination can view all MGM networks"
ON public.rede_mgm FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  )
);

CREATE POLICY "Coordination can manage all MGM networks"
ON public.rede_mgm FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'coordenacao'
  )
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_rede_mgm_comercial_id ON public.rede_mgm(comercial_id);
CREATE INDEX IF NOT EXISTS idx_rede_mgm_pai_contacto_id ON public.rede_mgm(pai_contacto_id);
CREATE INDEX IF NOT EXISTS idx_rede_mgm_estado ON public.rede_mgm(estado);
CREATE INDEX IF NOT EXISTS idx_rede_mgm_origem ON public.rede_mgm(origem);

-- Create trigger
DROP TRIGGER IF EXISTS update_rede_mgm_updated_at ON public.rede_mgm;
CREATE TRIGGER update_rede_mgm_updated_at
BEFORE UPDATE ON public.rede_mgm
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add contacto_mgm_id to registos_diarios
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'registos_diarios' AND column_name = 'contacto_mgm_id'
  ) THEN
    ALTER TABLE public.registos_diarios
    ADD COLUMN contacto_mgm_id UUID REFERENCES public.rede_mgm(id) ON DELETE SET NULL;
    
    CREATE INDEX idx_registos_diarios_contacto_mgm ON public.registos_diarios(contacto_mgm_id);
  END IF;
END $$;

-- Create view
CREATE OR REPLACE VIEW public.rede_mgm_stats AS
SELECT 
  comercial_id,
  COUNT(*) as total_contactos,
  COUNT(*) FILTER (WHERE estado = 'convertido') as convertidos,
  COUNT(*) FILTER (WHERE estado = 'em_contacto') as em_contacto,
  COUNT(*) FILTER (WHERE estado = 'nao_contactado') as nao_contactados,
  COUNT(*) FILTER (WHERE estado = 'sem_interesse') as sem_interesse,
  COUNT(*) FILTER (WHERE origem = 'mgm') as origem_mgm,
  COUNT(*) FILTER (WHERE origem = 'social') as origem_social,
  COUNT(*) FILTER (WHERE origem = 'contrato') as origem_contrato,
  COUNT(*) FILTER (WHERE pai_contacto_id IS NULL) as raizes,
  MAX(created_at) as ultimo_contacto_adicionado
FROM public.rede_mgm
GROUP BY comercial_id;

GRANT SELECT ON public.rede_mgm_stats TO authenticated;