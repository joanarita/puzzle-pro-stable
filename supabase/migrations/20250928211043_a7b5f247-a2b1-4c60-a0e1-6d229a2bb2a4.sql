-- Create intelligent suggestions table for B2B CRM
CREATE TABLE public.ia_sugestoes_b2b (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  id_kam UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  id_negocio UUID NULL, -- References b2b_parceiros or b2b_contratos
  negocio_tipo TEXT NULL, -- 'parceiro' or 'contrato'
  tipo TEXT NOT NULL CHECK (tipo IN ('prospeccao', 'pipeline', 'pos_venda', 'estrategia', 'argumentario', 'diversificacao')),
  sugestao_texto TEXT NOT NULL,
  sugestao_dados JSONB NULL DEFAULT '{}', -- Additional context data
  prioridade TEXT NOT NULL DEFAULT 'normal' CHECK (prioridade IN ('baixa', 'normal', 'alta', 'critica')),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aceite', 'ignorado', 'executado')),
  data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data_acao TIMESTAMP WITH TIME ZONE NULL,
  metadata JSONB NULL DEFAULT '{}', -- For analytics and tracking
  expires_at TIMESTAMP WITH TIME ZONE NULL DEFAULT (now() + INTERVAL '30 days'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ia_sugestoes_b2b ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "KAM can view own suggestions" ON public.ia_sugestoes_b2b
FOR SELECT USING (id_kam = auth.uid());

CREATE POLICY "KAM can update own suggestions" ON public.ia_sugestoes_b2b
FOR UPDATE USING (id_kam = auth.uid())
WITH CHECK (id_kam = auth.uid());

CREATE POLICY "Coordination can view all suggestions" ON public.ia_sugestoes_b2b
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
  )
);

CREATE POLICY "System can create suggestions" ON public.ia_sugestoes_b2b
FOR INSERT WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_ia_sugestoes_kam ON public.ia_sugestoes_b2b(id_kam);
CREATE INDEX idx_ia_sugestoes_status ON public.ia_sugestoes_b2b(status);
CREATE INDEX idx_ia_sugestoes_tipo ON public.ia_sugestoes_b2b(tipo);
CREATE INDEX idx_ia_sugestoes_created ON public.ia_sugestoes_b2b(data_criacao);

-- Create updated_at trigger
CREATE TRIGGER update_ia_sugestoes_updated_at
BEFORE UPDATE ON public.ia_sugestoes_b2b
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to process intelligent suggestions
CREATE OR REPLACE FUNCTION public.process_intelligent_suggestions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  suggestion_count INTEGER := 0;
  kam_record RECORD;
  partner_record RECORD;
  contract_record RECORD;
BEGIN
  -- Process pipeline stagnation suggestions
  FOR kam_record IN
    SELECT p.user_id as kam_id, p.nome as kam_nome
    FROM profiles p
    WHERE p.role = 'kam' AND p.estado = 'ativo'
  LOOP
    -- Check for stalled partners
    FOR partner_record IN
      SELECT bp.*
      FROM b2b_parceiros bp
      WHERE bp.owner_kam_id = kam_record.kam_id
        AND bp.estado IN ('prospeccao', 'proposta')
        AND bp.updated_at < (now() - INTERVAL '30 days')
        AND NOT EXISTS (
          SELECT 1 FROM ia_sugestoes_b2b s
          WHERE s.id_kam = kam_record.kam_id
            AND s.id_negocio = bp.id
            AND s.tipo = 'pipeline'
            AND s.data_criacao > (now() - INTERVAL '7 days')
        )
    LOOP
      INSERT INTO ia_sugestoes_b2b (
        id_kam, id_negocio, negocio_tipo, tipo, sugestao_texto, prioridade, sugestao_dados
      ) VALUES (
        kam_record.kam_id,
        partner_record.id,
        'parceiro',
        'pipeline',
        'Parceiro "' || partner_record.nome || '" parado há ' || 
        EXTRACT(days FROM (now() - partner_record.updated_at)) || ' dias. Sugestão: retomar contacto com nova proposta.',
        CASE 
          WHEN partner_record.updated_at < (now() - INTERVAL '60 days') THEN 'alta'
          ELSE 'normal'
        END,
        jsonb_build_object(
          'days_stalled', EXTRACT(days FROM (now() - partner_record.updated_at)),
          'partner_sector', partner_record.setor,
          'potential_kwh', partner_record.potencial_estimado_kwh
        )
      );
      suggestion_count := suggestion_count + 1;
    END LOOP;

    -- Check for portfolio concentration (diversification suggestions)
    WITH partner_stats AS (
      SELECT 
        COUNT(*) as total_partners,
        COUNT(*) FILTER (WHERE estado = 'fechado_ganho') as won_partners,
        SUM(potencial_estimado_kwh) FILTER (WHERE estado = 'fechado_ganho') as total_kwh
      FROM b2b_parceiros
      WHERE owner_kam_id = kam_record.kam_id
    ),
    top_partners AS (
      SELECT 
        SUM(potencial_estimado_kwh) as top_2_kwh
      FROM (
        SELECT potencial_estimado_kwh
        FROM b2b_parceiros
        WHERE owner_kam_id = kam_record.kam_id AND estado = 'fechado_ganho'
        ORDER BY potencial_estimado_kwh DESC
        LIMIT 2
      ) t
    )
    SELECT 
      ps.total_partners,
      ps.total_kwh,
      tp.top_2_kwh,
      CASE WHEN ps.total_kwh > 0 THEN (tp.top_2_kwh / ps.total_kwh) * 100 ELSE 0 END as concentration_pct
    FROM partner_stats ps, top_partners tp
    INTO partner_record;

    IF partner_record.concentration_pct > 70 AND partner_record.total_partners >= 2 THEN
      INSERT INTO ia_sugestoes_b2b (
        id_kam, tipo, sugestao_texto, prioridade, sugestao_dados
      ) VALUES (
        kam_record.kam_id,
        'diversificacao',
        'Portfolio concentrado: ' || ROUND(partner_record.concentration_pct) || 
        '% do volume vem de apenas 2 parceiros. Recomenda-se diversificar com novos parceiros.',
        'alta',
        jsonb_build_object(
          'concentration_percentage', partner_record.concentration_pct,
          'total_partners', partner_record.total_partners,
          'suggestion_actions', ARRAY['prospect_new_partners', 'different_sectors']
        )
      ) ON CONFLICT DO NOTHING;
      suggestion_count := suggestion_count + 1;
    END IF;

    -- Post-sale expansion suggestions
    FOR contract_record IN
      SELECT c.*, COALESCE(c.nome_empresa, p.nome, 'Cliente Direto') as cliente_nome
      FROM b2b_contratos c
      LEFT JOIN b2b_parceiros p ON p.id = c.id_parceiro
      WHERE c.id_kam = kam_record.kam_id
        AND c.estado = 'ganho'
        AND c.cma_kwh < 50000 -- Below average threshold
        AND c.updated_at < (now() - INTERVAL '90 days')
        AND NOT EXISTS (
          SELECT 1 FROM ia_sugestoes_b2b s
          WHERE s.id_kam = kam_record.kam_id
            AND s.id_negocio = c.id
            AND s.tipo = 'pos_venda'
            AND s.data_criacao > (now() - INTERVAL '30 days')
        )
    LOOP
      INSERT INTO ia_sugestoes_b2b (
        id_kam, id_negocio, negocio_tipo, tipo, sugestao_texto, prioridade, sugestao_dados
      ) VALUES (
        kam_record.kam_id,
        contract_record.id,
        'contrato',
        'pos_venda',
        'Cliente "' || contract_record.cliente_nome || '" consome abaixo da média do setor. ' ||
        'Oportunidade para propor expansão do contrato.',
        'normal',
        jsonb_build_object(
          'current_kwh', contract_record.cma_kwh,
          'expansion_potential', 50000 - contract_record.cma_kwh,
          'client_name', contract_record.cliente_nome
        )
      );
      suggestion_count := suggestion_count + 1;
    END LOOP;
  END LOOP;

  RETURN suggestion_count;
END;
$$;