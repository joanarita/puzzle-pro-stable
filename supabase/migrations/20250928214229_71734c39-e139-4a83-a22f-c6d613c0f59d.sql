-- Create table for B2B alerts system
CREATE TABLE public.b2b_alertas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_kam uuid NOT NULL,
  id_negocio uuid NULL, -- Can reference parceiros or contratos
  negocio_tipo text NULL CHECK (negocio_tipo IN ('parceiro', 'contrato', 'geral')),
  tipo text NOT NULL CHECK (tipo IN ('pipeline', 'pos_venda', 'estrategico', 'coordenacao')),
  mensagem_texto text NOT NULL,
  sugestao_acao text NOT NULL,
  severidade text NOT NULL DEFAULT 'media' CHECK (severidade IN ('baixa', 'media', 'alta', 'critica')),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'resolvido', 'ignorado')),
  metadata jsonb DEFAULT '{}',
  data_criacao timestamp with time zone NOT NULL DEFAULT now(),
  data_resolucao timestamp with time zone NULL,
  resolvido_por uuid NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.b2b_alertas ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "KAM can view own alerts" 
ON public.b2b_alertas 
FOR SELECT 
USING (id_kam = auth.uid());

CREATE POLICY "KAM can update own alerts" 
ON public.b2b_alertas 
FOR UPDATE 
USING (id_kam = auth.uid())
WITH CHECK (id_kam = auth.uid());

CREATE POLICY "Coordination can view all alerts" 
ON public.b2b_alertas 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "Coordination can manage all alerts" 
ON public.b2b_alertas 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "System can create alerts" 
ON public.b2b_alertas 
FOR INSERT 
WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_b2b_alertas_kam_status ON public.b2b_alertas(id_kam, status);
CREATE INDEX idx_b2b_alertas_tipo_severidade ON public.b2b_alertas(tipo, severidade);
CREATE INDEX idx_b2b_alertas_data_criacao ON public.b2b_alertas(data_criacao DESC);
CREATE INDEX idx_b2b_alertas_negocio ON public.b2b_alertas(id_negocio, negocio_tipo);

-- Create trigger for updated_at
CREATE TRIGGER update_b2b_alertas_updated_at
BEFORE UPDATE ON public.b2b_alertas
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to create B2B alerts (fixed parameter order)
CREATE OR REPLACE FUNCTION public.create_b2b_alert(
  p_id_kam uuid,
  p_tipo text,
  p_mensagem text,
  p_sugestao text,
  p_id_negocio uuid DEFAULT NULL,
  p_negocio_tipo text DEFAULT NULL,
  p_severidade text DEFAULT 'media',
  p_metadata jsonb DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  alert_id uuid;
BEGIN
  -- Check if similar alert already exists (prevent duplicates)
  IF EXISTS (
    SELECT 1 FROM b2b_alertas 
    WHERE id_kam = p_id_kam 
      AND tipo = p_tipo
      AND (id_negocio = p_id_negocio OR (id_negocio IS NULL AND p_id_negocio IS NULL))
      AND status = 'pendente'
      AND data_criacao > (now() - interval '24 hours')
  ) THEN
    RETURN NULL; -- Don't create duplicate
  END IF;
  
  INSERT INTO b2b_alertas (
    id_kam, id_negocio, negocio_tipo, tipo, 
    mensagem_texto, sugestao_acao, severidade, metadata
  ) VALUES (
    p_id_kam, p_id_negocio, p_negocio_tipo, p_tipo,
    p_mensagem, p_sugestao, p_severidade, p_metadata
  )
  RETURNING id INTO alert_id;
  
  RETURN alert_id;
END;
$$;

-- Function to resolve/ignore alerts
CREATE OR REPLACE FUNCTION public.resolve_b2b_alert(
  p_alert_id uuid,
  p_status text,
  p_resolucao_notas text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Validate status
  IF p_status NOT IN ('resolvido', 'ignorado') THEN
    RAISE EXCEPTION 'Invalid status. Must be resolvido or ignorado';
  END IF;
  
  -- Update alert
  UPDATE b2b_alertas 
  SET 
    status = p_status,
    data_resolucao = now(),
    resolvido_por = auth.uid(),
    metadata = metadata || jsonb_build_object('resolucao_notas', p_resolucao_notas),
    updated_at = now()
  WHERE id = p_alert_id 
    AND (id_kam = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles 
      WHERE user_id = auth.uid() 
        AND role IN ('coordenacao', 'direcao')
    ));
  
  RETURN FOUND;
END;
$$;