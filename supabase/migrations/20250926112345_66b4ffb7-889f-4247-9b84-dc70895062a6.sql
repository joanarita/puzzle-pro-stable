-- Corrigir utilizadores com estado inválido ou nulo
UPDATE public.profiles
SET estado = 'pendente'
WHERE estado IS NULL OR estado NOT IN ('pendente', 'ativo', 'inativo');