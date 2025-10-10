-- ============================================
-- FASE 1: Limpeza Total das Políticas RLS
-- ============================================

-- Drop all existing RLS policies on rede_mgm
DROP POLICY IF EXISTS "Comerciais podem ver sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "Comerciais podem inserir na sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "Comerciais podem atualizar sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "Comerciais podem deletar sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "KAM pode ver sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "KAM pode inserir na sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "KAM pode atualizar sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "KAM pode deletar sua rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "Coordenação full access rede MGM" ON public.rede_mgm;
DROP POLICY IF EXISTS "Direção read rede MGM" ON public.rede_mgm;

-- ============================================
-- FASE 2: Criação de Políticas RLS Corretas
-- ============================================

-- COMERCIAIS: Apenas contactos com role_origin = 'comercial'
CREATE POLICY "Comercial can select own comercial contacts"
ON public.rede_mgm
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'comercial'
  )
  AND role_origin = 'comercial'
  AND comercial_id = auth.uid()
);

CREATE POLICY "Comercial can insert own comercial contacts"
ON public.rede_mgm
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'comercial'
  )
  AND role_origin = 'comercial'
  AND comercial_id = auth.uid()
);

CREATE POLICY "Comercial can update own comercial contacts"
ON public.rede_mgm
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'comercial'
  )
  AND role_origin = 'comercial'
  AND comercial_id = auth.uid()
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'comercial'
  )
  AND role_origin = 'comercial'
  AND comercial_id = auth.uid()
);

CREATE POLICY "Comercial can delete own comercial contacts"
ON public.rede_mgm
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'comercial'
  )
  AND role_origin = 'comercial'
  AND comercial_id = auth.uid()
);

-- KAMs: Apenas contactos com role_origin = 'kam'
CREATE POLICY "KAM can select own kam contacts"
ON public.rede_mgm
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'kam'
  )
  AND role_origin = 'kam'
  AND comercial_id = auth.uid()
);

CREATE POLICY "KAM can insert own kam contacts"
ON public.rede_mgm
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'kam'
  )
  AND role_origin = 'kam'
  AND comercial_id = auth.uid()
);

CREATE POLICY "KAM can update own kam contacts"
ON public.rede_mgm
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'kam'
  )
  AND role_origin = 'kam'
  AND comercial_id = auth.uid()
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'kam'
  )
  AND role_origin = 'kam'
  AND comercial_id = auth.uid()
);

CREATE POLICY "KAM can delete own kam contacts"
ON public.rede_mgm
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'kam'
  )
  AND role_origin = 'kam'
  AND comercial_id = auth.uid()
);

-- COORDENAÇÃO: Acesso total
CREATE POLICY "Coordination full access rede MGM"
ON public.rede_mgm
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'coordenacao'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'coordenacao'
  )
);

-- DIREÇÃO: Acesso total (leitura e escrita)
CREATE POLICY "Direction full access rede MGM"
ON public.rede_mgm
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'direcao'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() 
      AND p.role = 'direcao'
  )
);