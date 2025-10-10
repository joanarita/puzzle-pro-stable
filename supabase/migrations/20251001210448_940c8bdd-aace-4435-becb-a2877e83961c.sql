-- 1. Update registos_diarios table to add MGM integration fields
ALTER TABLE registos_diarios 
ADD COLUMN IF NOT EXISTS origem text CHECK (origem IN ('direto', 'mgm', 'social', 'contrato')),
ADD COLUMN IF NOT EXISTS estado text CHECK (estado IN ('novo', 'em_contacto', 'convertido', 'sem_interesse')),
ADD COLUMN IF NOT EXISTS referenciador_id uuid REFERENCES rede_mgm(id) ON DELETE SET NULL;

-- Add indices for better performance
CREATE INDEX IF NOT EXISTS idx_registos_origem ON registos_diarios(origem);
CREATE INDEX IF NOT EXISTS idx_registos_estado ON registos_diarios(estado);
CREATE INDEX IF NOT EXISTS idx_registos_referenciador ON registos_diarios(referenciador_id);

-- 2. Create b2c_tasks table for automated task management
CREATE TABLE IF NOT EXISTS b2c_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contacto_id uuid REFERENCES rede_mgm(id) ON DELETE CASCADE NOT NULL,
  comercial_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE NOT NULL,
  descricao text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('chamada', 'visita', 'follow_up', 'pos_venda', 'expansao_mgm', 'reciclagem')),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'concluida', 'falhada', 'cancelada')),
  prazo timestamp with time zone NOT NULL,
  resultado text,
  auto_generated boolean DEFAULT true,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  completed_at timestamp with time zone
);

-- Enable RLS on b2c_tasks
ALTER TABLE b2c_tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for b2c_tasks
CREATE POLICY "Comercial can view own tasks"
  ON b2c_tasks FOR SELECT
  USING (comercial_id = auth.uid());

CREATE POLICY "Comercial can update own tasks"
  ON b2c_tasks FOR UPDATE
  USING (comercial_id = auth.uid());

CREATE POLICY "Comercial can insert own tasks"
  ON b2c_tasks FOR INSERT
  WITH CHECK (comercial_id = auth.uid());

CREATE POLICY "Coordination can view all tasks"
  ON b2c_tasks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ));

CREATE POLICY "Coordination can manage all tasks"
  ON b2c_tasks FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  ));

-- Add indices for b2c_tasks
CREATE INDEX IF NOT EXISTS idx_b2c_tasks_contacto ON b2c_tasks(contacto_id);
CREATE INDEX IF NOT EXISTS idx_b2c_tasks_comercial ON b2c_tasks(comercial_id);
CREATE INDEX IF NOT EXISTS idx_b2c_tasks_status ON b2c_tasks(status);
CREATE INDEX IF NOT EXISTS idx_b2c_tasks_prazo ON b2c_tasks(prazo);

-- 3. Create trigger function for auto-updating updated_at
CREATE OR REPLACE FUNCTION update_b2c_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER b2c_tasks_updated_at
  BEFORE UPDATE ON b2c_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_b2c_tasks_updated_at();

-- 4. Create function to auto-generate initial task when contact is created
CREATE OR REPLACE FUNCTION create_initial_b2c_task()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create task if contact is new
  IF NEW.estado = 'prospeccao' OR NEW.estado IS NULL THEN
    INSERT INTO b2c_tasks (
      contacto_id,
      comercial_id,
      descricao,
      tipo,
      prazo
    ) VALUES (
      NEW.id,
      NEW.comercial_id,
      'Contacto inicial: ' || NEW.nome,
      'chamada',
      now() + interval '48 hours'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER auto_create_initial_task
  AFTER INSERT ON rede_mgm
  FOR EACH ROW
  EXECUTE FUNCTION create_initial_b2c_task();

-- 5. Create function to handle status changes and auto-generate tasks
CREATE OR REPLACE FUNCTION handle_b2c_contact_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- When contact is converted, create expansion task
  IF NEW.estado = 'contrato' AND OLD.estado != 'contrato' THEN
    INSERT INTO b2c_tasks (
      contacto_id,
      comercial_id,
      descricao,
      tipo,
      prazo
    ) VALUES (
      NEW.id,
      NEW.comercial_id,
      'Expansão MGM: Pedir novos contactos a ' || NEW.nome,
      'expansao_mgm',
      now() + interval '7 days'
    );
  END IF;
  
  -- When contact is marked as no interest, create recovery task
  IF NEW.estado = 'sem_interesse' AND OLD.estado != 'sem_interesse' THEN
    INSERT INTO b2c_tasks (
      contacto_id,
      comercial_id,
      descricao,
      tipo,
      prazo
    ) VALUES (
      NEW.id,
      NEW.comercial_id,
      'Reciclagem: Reagendar contacto com ' || NEW.nome,
      'reciclagem',
      now() + interval '30 days'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER auto_handle_contact_status
  AFTER UPDATE ON rede_mgm
  FOR EACH ROW
  WHEN (OLD.estado IS DISTINCT FROM NEW.estado)
  EXECUTE FUNCTION handle_b2c_contact_status_change();

-- 6. Create view for task analytics
CREATE OR REPLACE VIEW b2c_task_analytics AS
SELECT 
  comercial_id,
  COUNT(*) FILTER (WHERE status = 'pendente') as tarefas_pendentes,
  COUNT(*) FILTER (WHERE status = 'concluida') as tarefas_concluidas,
  COUNT(*) FILTER (WHERE status = 'falhada') as tarefas_falhadas,
  COUNT(*) FILTER (WHERE status = 'pendente' AND prazo < now()) as tarefas_vencidas,
  ROUND(
    COUNT(*) FILTER (WHERE status = 'concluida')::numeric / 
    NULLIF(COUNT(*), 0) * 100, 
    2
  ) as taxa_conclusao
FROM b2c_tasks
GROUP BY comercial_id;