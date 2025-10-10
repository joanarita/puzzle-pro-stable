-- Adicionar coluna clube_premium à tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN clube_premium BOOLEAN NOT NULL DEFAULT false;

-- Comentário explicativo
COMMENT ON COLUMN public.profiles.clube_premium IS 'Indica se o utilizador faz parte do Clube Premium (partilha de 25%-35% vs comissão tradicional)';