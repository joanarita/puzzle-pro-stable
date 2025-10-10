-- Create B2B simulations table for storing simulation history
CREATE TABLE public.b2b_simulacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kam_id UUID NOT NULL,
  consumo_mensal_kwh INTEGER NOT NULL,
  duracao_meses INTEGER NOT NULL,
  cma_kwh INTEGER NOT NULL,
  valores_k INTEGER[] NOT NULL,
  resultados JSONB NOT NULL, -- Array of {k: number, p: number, c: number, t: number, comissao: number}
  t_parametros_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.b2b_simulacoes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "KAM can manage own simulations" 
ON public.b2b_simulacoes 
FOR ALL 
USING (kam_id = auth.uid())
WITH CHECK (kam_id = auth.uid());

CREATE POLICY "Coordination can view all simulations" 
ON public.b2b_simulacoes 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
));

-- Function to create B2B simulation with multiple K values
CREATE OR REPLACE FUNCTION public.create_b2b_simulation(
  p_consumo_mensal_kwh INTEGER,
  p_duracao_meses INTEGER,
  p_valores_k INTEGER[]
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cma_kwh INTEGER;
  v_t_params RECORD;
  v_resultado JSONB := '[]'::jsonb;
  v_k INTEGER;
  v_p NUMERIC;
  v_c NUMERIC;
  v_t NUMERIC;
  v_comissao NUMERIC;
  v_simulation_id UUID;
  v_result JSONB;
BEGIN
  -- Calculate CMA
  v_cma_kwh := p_consumo_mensal_kwh * p_duracao_meses;
  
  -- Get active T parameters
  SELECT * INTO v_t_params
  FROM b2b_parametros_t
  WHERE ativo = true
  ORDER BY created_at DESC
  LIMIT 1;
  
  IF v_t_params.id IS NULL THEN
    RAISE EXCEPTION 'No active T parameters found';
  END IF;
  
  -- Calculate for each K value
  FOREACH v_k IN ARRAY p_valores_k
  LOOP
    -- Apply formulas
    v_p := v_cma_kwh::NUMERIC / 1000;
    v_c := v_p * v_k;
    
    -- Get T value for this CMA
    v_t := b2b_t_por_cma(v_cma_kwh);
    
    IF v_t IS NULL THEN
      v_t := 0;
    END IF;
    
    v_comissao := v_c * v_t;
    
    -- Add to results
    v_resultado := v_resultado || jsonb_build_object(
      'k', v_k,
      'p', ROUND(v_p, 3),
      'c', ROUND(v_c, 2),
      't', ROUND(v_t, 2),
      'comissao', ROUND(v_comissao, 2)
    );
  END LOOP;
  
  -- Save simulation
  INSERT INTO b2b_simulacoes (
    kam_id,
    consumo_mensal_kwh,
    duracao_meses,
    cma_kwh,
    valores_k,
    resultados,
    t_parametros_id
  ) VALUES (
    auth.uid(),
    p_consumo_mensal_kwh,
    p_duracao_meses,
    v_cma_kwh,
    p_valores_k,
    v_resultado,
    v_t_params.id
  )
  RETURNING id INTO v_simulation_id;
  
  -- Return complete result
  SELECT jsonb_build_object(
    'simulation_id', v_simulation_id,
    'cma_kwh', v_cma_kwh,
    'consumo_mensal_kwh', p_consumo_mensal_kwh,
    'duracao_meses', p_duracao_meses,
    'resultados', v_resultado,
    't_parametros_version', v_t_params.versao
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;