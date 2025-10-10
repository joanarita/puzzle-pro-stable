-- Add missing fields to missions and campaigns tables

-- Add loja_id to missions
ALTER TABLE public.missoes 
ADD COLUMN IF NOT EXISTS loja_id uuid REFERENCES public.lojas(id) ON DELETE SET NULL;

-- Add tipo and criterio_vitoria to campaigns
ALTER TABLE public.campanhas 
ADD COLUMN IF NOT EXISTS tipo text CHECK (tipo IN ('competitiva', 'colaborativa')) DEFAULT 'competitiva';

ALTER TABLE public.campanhas 
ADD COLUMN IF NOT EXISTS criterio_vitoria text;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_missoes_loja_id ON public.missoes(loja_id);
CREATE INDEX IF NOT EXISTS idx_campanhas_tipo ON public.campanhas(tipo);

COMMENT ON COLUMN public.missoes.loja_id IS 'Optional store/team assignment for mission';
COMMENT ON COLUMN public.campanhas.tipo IS 'Campaign type: competitive or collaborative';
COMMENT ON COLUMN public.campanhas.criterio_vitoria IS 'Victory criteria description for the campaign';