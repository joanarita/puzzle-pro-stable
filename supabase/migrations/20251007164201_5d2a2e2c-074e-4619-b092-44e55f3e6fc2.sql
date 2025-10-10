-- ============================================
-- Adicionar store_id à tabela profiles
-- ============================================
-- Para associar Comerciais a uma loja específica

-- Adicionar coluna store_id à tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.lojas(id);

-- Criar índice para melhor performance nas queries
CREATE INDEX IF NOT EXISTS idx_profiles_store_id ON public.profiles(store_id);

-- Adicionar comentário para documentação
COMMENT ON COLUMN public.profiles.store_id IS 'Loja associada ao perfil (obrigatório para role=comercial)';

-- Nota: A validação de que store_id é obrigatório para comerciais será feita na aplicação