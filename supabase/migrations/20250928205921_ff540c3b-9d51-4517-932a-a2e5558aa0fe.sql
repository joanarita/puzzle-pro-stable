-- Create loss reasons lookup table
CREATE TABLE IF NOT EXISTS public.b2b_motivos_perda (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  motivo TEXT UNIQUE NOT NULL,
  categoria TEXT NOT NULL, -- 'preco', 'concorrencia', 'timing', 'outro'
  descricao TEXT,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default loss reasons
INSERT INTO public.b2b_motivos_perda (motivo, categoria, descricao) VALUES
('Preço elevado', 'preco', 'Cliente considerou a proposta cara'),
('Concorrência ofereceu melhor preço', 'concorrencia', 'Competitor teve proposta mais competitiva'),
('Decisão adiada', 'timing', 'Cliente decidiu adiar a decisão'),
('Não aprovado internamente', 'timing', 'Não conseguiu aprovação interna'),
('Mudança de prioridades', 'timing', 'Mudaram as prioridades do negócio'),
('Falta de orçamento', 'preco', 'Cliente não tem orçamento disponível'),
('Perdeu contacto', 'outro', 'Cliente deixou de responder'),
('Não interessado', 'outro', 'Cliente não demonstrou interesse'),
('Projeto cancelado', 'timing', 'Projeto foi cancelado pelo cliente'),
('Outro motivo', 'outro', 'Outro motivo não listado')
ON CONFLICT (motivo) DO NOTHING;

-- Add post-sale tracking fields to contracts
ALTER TABLE public.b2b_contratos 
ADD COLUMN IF NOT EXISTS data_ultimo_followup TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS proximo_followup TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS status_pos_venda TEXT DEFAULT 'pendente',
ADD COLUMN IF NOT EXISTS notas_pos_venda TEXT;

-- Add expiration alerts table
CREATE TABLE IF NOT EXISTS public.b2b_alertas_expiracao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contrato_id UUID REFERENCES public.b2b_contratos(id) ON DELETE CASCADE,
  data_alerta DATE NOT NULL,
  enviado BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create performance tracking table
CREATE TABLE IF NOT EXISTS public.b2b_performance_kam (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kam_id UUID NOT NULL,
  mes_ano TEXT NOT NULL, -- format: 'YYYY-MM'
  total_parceiros INTEGER DEFAULT 0,
  total_contratos_diretos INTEGER DEFAULT 0,
  total_contratos_fechados INTEGER DEFAULT 0,
  volume_kwh_total NUMERIC DEFAULT 0,
  taxa_conversao NUMERIC DEFAULT 0,
  tempo_medio_pipeline NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(kam_id, mes_ano)
);

-- Enable RLS on new tables
ALTER TABLE public.b2b_motivos_perda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_alertas_expiracao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_performance_kam ENABLE ROW LEVEL SECURITY;

-- RLS Policies for loss reasons (readable by all)
CREATE POLICY "Everyone can read loss reasons" ON public.b2b_motivos_perda
FOR SELECT USING (true);

-- RLS Policies for expiration alerts
CREATE POLICY "KAM can view own contract alerts" ON public.b2b_alertas_expiracao
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.b2b_contratos c
    WHERE c.id = contrato_id AND c.id_kam = auth.uid()
  )
);

CREATE POLICY "Coordination can view all alerts" ON public.b2b_alertas_expiracao
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  )
);

-- RLS Policies for performance tracking
CREATE POLICY "KAM can view own performance" ON public.b2b_performance_kam
FOR SELECT USING (kam_id = auth.uid());

CREATE POLICY "Coordination can view all performance" ON public.b2b_performance_kam
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  )
);

-- Function to calculate and update KAM performance
CREATE OR REPLACE FUNCTION public.calculate_kam_performance(p_kam_id UUID, p_month TEXT DEFAULT to_char(now(), 'YYYY-MM'))
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_parceiros INTEGER;
  v_total_contratos_diretos INTEGER;
  v_total_fechados INTEGER;
  v_volume_total NUMERIC;
  v_taxa_conversao NUMERIC;
  v_tempo_medio NUMERIC;
BEGIN
  -- Calculate metrics for the specified month
  SELECT 
    COUNT(CASE WHEN origem = 'parceiro' THEN 1 END),
    COUNT(CASE WHEN origem = 'direto' THEN 1 END),
    COUNT(CASE WHEN estado IN ('ganho', 'fechado_ganho') THEN 1 END),
    COALESCE(SUM(CASE WHEN estado IN ('ganho', 'fechado_ganho') THEN cma_kwh ELSE 0 END), 0)
  INTO v_total_parceiros, v_total_contratos_diretos, v_total_fechados, v_volume_total
  FROM public.b2b_contratos
  WHERE id_kam = p_kam_id 
    AND to_char(created_at, 'YYYY-MM') = p_month;

  -- Calculate conversion rate
  v_taxa_conversao := CASE 
    WHEN (v_total_parceiros + v_total_contratos_diretos) > 0 
    THEN (v_total_fechados::NUMERIC / (v_total_parceiros + v_total_contratos_diretos)::NUMERIC) * 100
    ELSE 0 
  END;

  -- Calculate average pipeline time (simplified)
  SELECT COALESCE(AVG(EXTRACT(days FROM updated_at - created_at)), 0)
  INTO v_tempo_medio
  FROM public.b2b_contratos
  WHERE id_kam = p_kam_id 
    AND estado IN ('ganho', 'fechado_ganho', 'perdido', 'fechado_perdido')
    AND to_char(created_at, 'YYYY-MM') = p_month;

  -- Insert or update performance record
  INSERT INTO public.b2b_performance_kam (
    kam_id, mes_ano, total_parceiros, total_contratos_diretos,
    total_contratos_fechados, volume_kwh_total, taxa_conversao, tempo_medio_pipeline
  ) VALUES (
    p_kam_id, p_month, v_total_parceiros, v_total_contratos_diretos,
    v_total_fechados, v_volume_total, v_taxa_conversao, v_tempo_medio
  )
  ON CONFLICT (kam_id, mes_ano) 
  DO UPDATE SET
    total_parceiros = EXCLUDED.total_parceiros,
    total_contratos_diretos = EXCLUDED.total_contratos_diretos,
    total_contratos_fechados = EXCLUDED.total_contratos_fechados,
    volume_kwh_total = EXCLUDED.volume_kwh_total,
    taxa_conversao = EXCLUDED.taxa_conversao,
    tempo_medio_pipeline = EXCLUDED.tempo_medio_pipeline,
    updated_at = now();
END;
$$;

-- Trigger to update performance when contracts change
CREATE OR REPLACE FUNCTION public.update_performance_on_contract_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update performance for current month
  PERFORM public.calculate_kam_performance(COALESCE(NEW.id_kam, OLD.id_kam));
  
  -- If contract moved between KAMs, update both
  IF OLD.id_kam IS DISTINCT FROM NEW.id_kam THEN
    PERFORM public.calculate_kam_performance(OLD.id_kam);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger for performance updates
DROP TRIGGER IF EXISTS trigger_update_performance ON public.b2b_contratos;
CREATE TRIGGER trigger_update_performance
  AFTER INSERT OR UPDATE OR DELETE ON public.b2b_contratos
  FOR EACH ROW EXECUTE FUNCTION public.update_performance_on_contract_change();

-- Function to create post-sale alerts for new won deals
CREATE OR REPLACE FUNCTION public.create_post_sale_alerts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only create alerts for newly won deals
  IF NEW.estado IN ('ganho', 'fechado_ganho') AND 
     (OLD.estado IS NULL OR OLD.estado NOT IN ('ganho', 'fechado_ganho')) THEN
    
    -- Set next follow-up date (7 days after closing)
    NEW.proximo_followup := NEW.updated_at + INTERVAL '7 days';
    NEW.status_pos_venda := 'pendente';
    
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for post-sale alerts
DROP TRIGGER IF EXISTS trigger_create_post_sale_alerts ON public.b2b_contratos;
CREATE TRIGGER trigger_create_post_sale_alerts
  BEFORE UPDATE ON public.b2b_contratos
  FOR EACH ROW EXECUTE FUNCTION public.create_post_sale_alerts();