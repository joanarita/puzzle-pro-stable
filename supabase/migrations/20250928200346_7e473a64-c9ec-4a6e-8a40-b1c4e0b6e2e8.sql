-- Add contact fields to b2b_contratos for direct deals
ALTER TABLE b2b_contratos 
ADD COLUMN contacto_nome text,
ADD COLUMN contacto_email text,
ADD COLUMN contacto_telefone text;

-- Update estado values for direct deals pipeline
UPDATE b2b_contratos 
SET estado = CASE 
  WHEN estado = 'fechado' THEN 'ganho'
  ELSE estado
END
WHERE origem = 'direto';

-- Add check constraint for direct deal states
ALTER TABLE b2b_contratos 
DROP CONSTRAINT IF EXISTS check_direct_deal_estado;

ALTER TABLE b2b_contratos 
ADD CONSTRAINT check_direct_deal_estado 
CHECK (
  (origem != 'direto') OR 
  (origem = 'direto' AND estado IN ('prospeccao', 'proposta', 'ganho', 'perdido'))
);

-- Create contacts management table for direct deals
CREATE TABLE IF NOT EXISTS b2b_direct_deal_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contrato_id uuid REFERENCES b2b_contratos(id) ON DELETE CASCADE,
  nome text NOT NULL,
  email text NOT NULL,
  telefone text NOT NULL,
  is_principal boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on contacts table
ALTER TABLE b2b_direct_deal_contacts ENABLE ROW LEVEL SECURITY;

-- RLS policies for contacts
CREATE POLICY "KAM can manage own deal contacts" 
ON b2b_direct_deal_contacts 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM b2b_contratos c 
  WHERE c.id = contrato_id AND c.id_kam = auth.uid()
));

CREATE POLICY "Coordination can manage all deal contacts" 
ON b2b_direct_deal_contacts 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles p 
  WHERE p.user_id = auth.uid() AND p.role = 'coordenacao'
));

CREATE POLICY "Direction can view all deal contacts" 
ON b2b_direct_deal_contacts 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM profiles p 
  WHERE p.user_id = auth.uid() AND p.role = 'direcao'
));

-- Create follow-up tasks table for won deals
CREATE TABLE IF NOT EXISTS b2b_followup_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contrato_id uuid REFERENCES b2b_contratos(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descricao text,
  tipo text DEFAULT 'pos_venda',
  prazo timestamptz NOT NULL,
  estado text DEFAULT 'pendente' CHECK (estado IN ('pendente', 'concluida', 'cancelada')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on follow-up tasks
ALTER TABLE b2b_followup_tasks ENABLE ROW LEVEL SECURITY;

-- RLS policies for follow-up tasks
CREATE POLICY "KAM can manage own followup tasks" 
ON b2b_followup_tasks 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM b2b_contratos c 
  WHERE c.id = contrato_id AND c.id_kam = auth.uid()
));

CREATE POLICY "Coordination can manage all followup tasks" 
ON b2b_followup_tasks 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles p 
  WHERE p.user_id = auth.uid() AND p.role = 'coordenacao'
));

-- Create recovery alerts table for lost deals
CREATE TABLE IF NOT EXISTS b2b_recovery_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contrato_id uuid REFERENCES b2b_contratos(id) ON DELETE CASCADE,
  motivo_perda text,
  prazo_recontacto timestamptz DEFAULT (now() + interval '30 days'),
  estado text DEFAULT 'pendente' CHECK (estado IN ('pendente', 'recontactado', 'cancelado')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on recovery alerts
ALTER TABLE b2b_recovery_alerts ENABLE ROW LEVEL SECURITY;

-- RLS policies for recovery alerts
CREATE POLICY "KAM can manage own recovery alerts" 
ON b2b_recovery_alerts 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM b2b_contratos c 
  WHERE c.id = contrato_id AND c.id_kam = auth.uid()
));

CREATE POLICY "Coordination can manage all recovery alerts" 
ON b2b_recovery_alerts 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles p 
  WHERE p.user_id = auth.uid() AND p.role = 'coordenacao'
));

-- Function to automatically create follow-up tasks for won deals
CREATE OR REPLACE FUNCTION create_followup_tasks_for_won_deal()
RETURNS TRIGGER AS $$
BEGIN
  -- Only for direct deals that changed to 'ganho'
  IF NEW.origem = 'direto' AND NEW.estado = 'ganho' AND OLD.estado != 'ganho' THEN
    -- Create follow-up tasks
    INSERT INTO b2b_followup_tasks (contrato_id, titulo, descricao, prazo) VALUES
    (NEW.id, 'Contacto pós-venda (7 dias)', 'Contactar cliente para verificar satisfação inicial', now() + interval '7 days'),
    (NEW.id, 'Follow-up mensal', 'Contacto mensal de acompanhamento', now() + interval '30 days'),
    (NEW.id, 'Revisão trimestral', 'Revisão trimestral do contrato e satisfação', now() + interval '90 days');
  END IF;
  
  -- Create recovery alert for lost deals
  IF NEW.origem = 'direto' AND NEW.estado = 'perdido' AND OLD.estado != 'perdido' THEN
    INSERT INTO b2b_recovery_alerts (contrato_id, motivo_perda) 
    VALUES (NEW.id, 'Negócio perdido - agendar recontacto');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic follow-up and recovery
CREATE TRIGGER trigger_followup_recovery_direct_deals
  AFTER UPDATE ON b2b_contratos
  FOR EACH ROW
  WHEN (NEW.origem = 'direto')
  EXECUTE FUNCTION create_followup_tasks_for_won_deal();

-- Function to transfer direct deals between KAMs
CREATE OR REPLACE FUNCTION b2b_transfer_direct_deals(
  p_de_kam uuid, 
  p_para_kam uuid, 
  p_motivo text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_count_deals int;
  v_transfer_id uuid;
BEGIN
  -- Check if current user is coordination
  IF NOT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role = 'coordenacao'
  ) THEN
    RAISE EXCEPTION 'Apenas coordenação pode transferir negócios diretos';
  END IF;

  -- Transfer direct deals
  UPDATE b2b_contratos 
  SET id_kam = p_para_kam 
  WHERE id_kam = p_de_kam AND origem = 'direto';
  
  GET DIAGNOSTICS v_count_deals = ROW_COUNT;

  -- Log the transfer
  INSERT INTO b2b_portfolio_transfers (
    de_kam, 
    para_kam, 
    total_contratos, 
    total_parceiros,
    motivo, 
    created_by
  ) VALUES (
    p_de_kam, 
    p_para_kam, 
    v_count_deals,
    0, -- No partners in direct deals transfer
    COALESCE(p_motivo, 'Transferência de negócios diretos'), 
    auth.uid()
  )
  RETURNING id INTO v_transfer_id;

  RETURN jsonb_build_object(
    'success', true,
    'transferred_deals', v_count_deals,
    'transfer_id', v_transfer_id
  );
END;
$$;