-- Adicionar políticas para utilizadores direção sem causar recursão
-- Usar uma abordagem mais direta com subquery simples

CREATE POLICY "Direction users can view all profiles"
ON public.profiles FOR SELECT
USING (
  auth.uid() = user_id OR 
  auth.uid() IN (
    SELECT user_id FROM public.profiles WHERE role = 'direcao'
  )
);

-- Permitir que utilizadores direção atualizem qualquer perfil
CREATE POLICY "Direction users can update all profiles"
ON public.profiles FOR UPDATE
USING (
  auth.uid() = user_id OR 
  auth.uid() IN (
    SELECT user_id FROM public.profiles WHERE role = 'direcao'
  )
);

-- Permitir que utilizadores direção eliminem perfis
CREATE POLICY "Direction users can delete profiles"
ON public.profiles FOR DELETE
USING (
  auth.uid() IN (
    SELECT user_id FROM public.profiles WHERE role = 'direcao'
  )
);