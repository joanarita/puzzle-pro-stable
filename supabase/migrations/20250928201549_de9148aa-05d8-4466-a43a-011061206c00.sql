-- Comprehensive RLS setup for B2B module
-- First, ensure all tables have proper ownership tracking

-- Add created_by fields where missing
ALTER TABLE b2b_parceiros ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE b2b_contratos ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE b2b_atividades ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE b2b_parceiros_contactos ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();

-- Update existing records to have proper created_by values
UPDATE b2b_parceiros SET created_by = owner_kam_id WHERE created_by IS NULL AND owner_kam_id IS NOT NULL;
UPDATE b2b_parceiros SET created_by = id_kam WHERE created_by IS NULL AND id_kam IS NOT NULL;
UPDATE b2b_contratos SET created_by = id_kam WHERE created_by IS NULL;
UPDATE b2b_atividades SET created_by = id_kam WHERE created_by IS NULL;

-- Now drop all existing policies to recreate them consistently
DROP POLICY IF EXISTS "p_b2b_parceiros_all_coord" ON b2b_parceiros;
DROP POLICY IF EXISTS "KAM can insert own parceiros" ON b2b_parceiros;
DROP POLICY IF EXISTS "p_b2b_parceiros_read_dir" ON b2b_parceiros;
DROP POLICY IF EXISTS "p_b2b_parceiros_select_kam" ON b2b_parceiros;
DROP POLICY IF EXISTS "p_b2b_parceiros_upd_kam" ON b2b_parceiros;

DROP POLICY IF EXISTS "Coordination full access contracts" ON b2b_contratos;
DROP POLICY IF EXISTS "KAM can manage own contracts" ON b2b_contratos;
DROP POLICY IF EXISTS "Direction read contracts" ON b2b_contratos;

DROP POLICY IF EXISTS "Coordination full access activities" ON b2b_atividades;
DROP POLICY IF EXISTS "KAM can manage own activities" ON b2b_atividades;
DROP POLICY IF EXISTS "Direction read activities" ON b2b_atividades;

DROP POLICY IF EXISTS "KAM can manage own partner contacts" ON b2b_parceiros_contactos;

-- Keep T parameters policies as they are working correctly
-- DROP POLICY IF EXISTS "Direção full access parâmetros T" ON b2b_parametros_t;
-- DROP POLICY IF EXISTS "Todos podem consultar parâmetros T" ON b2b_parametros_t;

-- ========================================
-- 1. B2B_PARCEIROS POLICIES
-- ========================================

-- KAM policies for partners
CREATE POLICY "kam_can_insert_parceiros" 
ON b2b_parceiros FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND owner_kam_id = auth.uid()
);

CREATE POLICY "kam_can_select_own_parceiros" 
ON b2b_parceiros FOR SELECT 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND owner_kam_id = auth.uid()
);

CREATE POLICY "kam_can_update_own_parceiros" 
ON b2b_parceiros FOR UPDATE 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND owner_kam_id = auth.uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND owner_kam_id = auth.uid()
);

-- Coordination policies for partners (full access)
CREATE POLICY "coordenacao_full_access_parceiros" 
ON b2b_parceiros FOR ALL 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'));

-- Direction policies for partners (read-only)
CREATE POLICY "direcao_read_all_parceiros" 
ON b2b_parceiros FOR SELECT 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao'));

-- ========================================
-- 2. B2B_CONTRATOS POLICIES
-- ========================================

-- KAM policies for contracts
CREATE POLICY "kam_can_insert_contratos" 
ON b2b_contratos FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
);

CREATE POLICY "kam_can_select_own_contratos" 
ON b2b_contratos FOR SELECT 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
);

CREATE POLICY "kam_can_update_own_contratos" 
ON b2b_contratos FOR UPDATE 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
);

-- Coordination policies for contracts (full access)
CREATE POLICY "coordenacao_full_access_contratos" 
ON b2b_contratos FOR ALL 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'));

-- Direction policies for contracts (read-only)
CREATE POLICY "direcao_read_all_contratos" 
ON b2b_contratos FOR SELECT 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao'));

-- ========================================
-- 3. B2B_ATIVIDADES POLICIES
-- ========================================

-- KAM policies for activities
CREATE POLICY "kam_can_insert_atividades" 
ON b2b_atividades FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
);

CREATE POLICY "kam_can_select_own_atividades" 
ON b2b_atividades FOR SELECT 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
);

CREATE POLICY "kam_can_update_own_atividades" 
ON b2b_atividades FOR UPDATE 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND id_kam = auth.uid()
);

-- Coordination policies for activities (full access)
CREATE POLICY "coordenacao_full_access_atividades" 
ON b2b_atividades FOR ALL 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'));

-- Direction policies for activities (read-only)
CREATE POLICY "direcao_read_all_atividades" 
ON b2b_atividades FOR SELECT 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao'));

-- ========================================
-- 4. B2B_PARCEIROS_CONTACTOS POLICIES
-- ========================================

-- KAM policies for contacts (based on partner ownership)
CREATE POLICY "kam_can_insert_contactos" 
ON b2b_parceiros_contactos FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND EXISTS (
    SELECT 1 FROM b2b_parceiros p 
    WHERE p.id = parceiro_id AND p.owner_kam_id = auth.uid()
  )
);

CREATE POLICY "kam_can_select_own_contactos" 
ON b2b_parceiros_contactos FOR SELECT 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND EXISTS (
    SELECT 1 FROM b2b_parceiros p 
    WHERE p.id = parceiro_id AND p.owner_kam_id = auth.uid()
  )
);

CREATE POLICY "kam_can_update_own_contactos" 
ON b2b_parceiros_contactos FOR UPDATE 
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND EXISTS (
    SELECT 1 FROM b2b_parceiros p 
    WHERE p.id = parceiro_id AND p.owner_kam_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'kam')
  AND EXISTS (
    SELECT 1 FROM b2b_parceiros p 
    WHERE p.id = parceiro_id AND p.owner_kam_id = auth.uid()
  )
);

-- Coordination policies for contacts (full access)
CREATE POLICY "coordenacao_full_access_contactos" 
ON b2b_parceiros_contactos FOR ALL 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coordenacao'));

-- Direction policies for contacts (read-only)
CREATE POLICY "direcao_read_all_contactos" 
ON b2b_parceiros_contactos FOR SELECT 
TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'direcao'));