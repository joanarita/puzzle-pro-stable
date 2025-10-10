-- Create missoes_visiveis table to link missions to users
CREATE TABLE IF NOT EXISTS missoes_visiveis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  missao_id uuid REFERENCES missoes_estrategicas(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE,
  atribuida_em timestamp with time zone DEFAULT now(),
  UNIQUE(missao_id, user_id)
);

-- Enable RLS
ALTER TABLE missoes_visiveis ENABLE ROW LEVEL SECURITY;

-- RLS Policies for missoes_visiveis
CREATE POLICY "Users can view their assigned missions"
  ON missoes_visiveis FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Direction can manage mission assignments"
  ON missoes_visiveis FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role = 'direcao'
  ));

-- Function to replicate mission to all active comercial/kam users
CREATE OR REPLACE FUNCTION fn_replicar_missao()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only replicate if created by direction and not fake
  IF NEW.fake = false AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = NEW.created_by AND role = 'direcao'
  ) THEN
    -- Insert for all active comercial and kam users
    INSERT INTO missoes_visiveis (missao_id, user_id)
    SELECT NEW.id, p.user_id
    FROM profiles p
    WHERE p.role IN ('comercial', 'kam')
      AND p.estado = 'ativo'
    ON CONFLICT (missao_id, user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to replicate mission after insert
CREATE TRIGGER trg_replicar_missao
  AFTER INSERT ON missoes_estrategicas
  FOR EACH ROW
  EXECUTE FUNCTION fn_replicar_missao();

-- Also replicate when mission is activated
CREATE OR REPLACE FUNCTION fn_replicar_missao_ativacao()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If mission was just activated and created by direction
  IF NEW.ativa = true AND OLD.ativa = false AND NEW.fake = false AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = NEW.created_by AND role = 'direcao'
  ) THEN
    -- Insert for all active comercial and kam users
    INSERT INTO missoes_visiveis (missao_id, user_id)
    SELECT NEW.id, p.user_id
    FROM profiles p
    WHERE p.role IN ('comercial', 'kam')
      AND p.estado = 'ativo'
    ON CONFLICT (missao_id, user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for activation
CREATE TRIGGER trg_replicar_missao_ativacao
  AFTER UPDATE ON missoes_estrategicas
  FOR EACH ROW
  WHEN (NEW.ativa IS DISTINCT FROM OLD.ativa)
  EXECUTE FUNCTION fn_replicar_missao_ativacao();

-- Enable realtime for missoes_visiveis
ALTER PUBLICATION supabase_realtime ADD TABLE missoes_visiveis;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_missoes_visiveis_user_id 
  ON missoes_visiveis(user_id);
CREATE INDEX IF NOT EXISTS idx_missoes_visiveis_missao_id 
  ON missoes_visiveis(missao_id);