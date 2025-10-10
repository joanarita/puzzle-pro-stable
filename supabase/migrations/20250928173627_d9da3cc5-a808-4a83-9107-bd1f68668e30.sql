-- Add missing fields to b2b_contratos table for direct deals
ALTER TABLE public.b2b_contratos 
ADD COLUMN IF NOT EXISTS nome_empresa TEXT,
ADD COLUMN IF NOT EXISTS setor TEXT,
ADD COLUMN IF NOT EXISTS localizacao TEXT,
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'prospeccao';