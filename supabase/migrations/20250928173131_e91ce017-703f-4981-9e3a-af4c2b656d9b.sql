-- Create enums only if they don't exist
DO $$ BEGIN
    CREATE TYPE b2b_parceiro_estado AS ENUM ('novo', 'negociacao', 'fechado');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE b2b_contrato_origem AS ENUM ('parceiro', 'direto');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE b2b_atividade_tipo AS ENUM ('reuniao', 'chamada', 'email', 'nota');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE ausencia_status AS ENUM ('ativa', 'encerrada');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Drop existing B2B tables if they exist (to recreate with correct structure)
DROP TABLE IF EXISTS b2b_contratos CASCADE;
DROP TABLE IF EXISTS b2b_atividades CASCADE;
DROP TABLE IF EXISTS b2b_parceiros CASCADE;
DROP TABLE IF EXISTS parametros_b2b CASCADE;
DROP TABLE IF EXISTS ausencias CASCADE;
DROP TABLE IF EXISTS substituicoes CASCADE;

-- Create b2b_parceiros table
CREATE TABLE public.b2b_parceiros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    nome TEXT NOT NULL,
    setor TEXT,
    localizacao TEXT,
    contacto_principal TEXT,
    potencial_estimado INTEGER,
    estado b2b_parceiro_estado NOT NULL DEFAULT 'novo',
    id_kam UUID NOT NULL REFERENCES auth.users(id)
);

-- Create parametros_b2b table (needs to exist before b2b_contratos for trigger)
CREATE TABLE public.parametros_b2b (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    t_base NUMERIC NOT NULL,
    escalao1 INTEGER NOT NULL,
    escalao2 INTEGER NOT NULL,
    escalao3 INTEGER NOT NULL,
    partilha_parceiro NUMERIC NOT NULL,
    pontos_puzzle_por_contrato INTEGER NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT true
);

-- Create b2b_contratos table
CREATE TABLE public.b2b_contratos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    id_kam UUID NOT NULL REFERENCES auth.users(id),
    id_parceiro UUID REFERENCES public.b2b_parceiros(id),
    origem b2b_contrato_origem NOT NULL,
    cma_kwh INTEGER NOT NULL,
    duracao_meses INTEGER NOT NULL DEFAULT 12,
    margem_k INTEGER NOT NULL,
    comissao_calculada NUMERIC NOT NULL,
    is_substituicao BOOLEAN NOT NULL DEFAULT false,
    id_comercial_original UUID REFERENCES auth.users(id),
    id_kam_substituto UUID REFERENCES auth.users(id)
);

-- Create b2b_atividades table
CREATE TABLE public.b2b_atividades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_parceiro UUID NOT NULL REFERENCES public.b2b_parceiros(id),
    descricao TEXT NOT NULL,
    tipo b2b_atividade_tipo NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    id_kam UUID NOT NULL REFERENCES auth.users(id)
);

-- Create ausencias table
CREATE TABLE public.ausencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_comercial UUID NOT NULL REFERENCES auth.users(id),
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL,
    motivo TEXT NOT NULL,
    status ausencia_status NOT NULL DEFAULT 'ativa'
);

-- Create substituicoes table
CREATE TABLE public.substituicoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_ausencia UUID NOT NULL REFERENCES public.ausencias(id),
    id_kam_substituto UUID NOT NULL REFERENCES auth.users(id),
    ativo BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert default parameters
INSERT INTO public.parametros_b2b (t_base, escalao1, escalao2, escalao3, partilha_parceiro, pontos_puzzle_por_contrato)
VALUES (0.05, 50000, 150000, 500000, 0.15, 10);

-- Enable RLS on all tables
ALTER TABLE public.b2b_parceiros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_contratos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_atividades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parametros_b2b ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ausencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.substituicoes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for b2b_parceiros
CREATE POLICY "KAM can manage own partners" ON public.b2b_parceiros
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'kam' 
        AND b2b_parceiros.id_kam = auth.uid()
    )
);

CREATE POLICY "Coordination full access partners" ON public.b2b_parceiros
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'coordenacao'
    )
);

CREATE POLICY "Direction read partners" ON public.b2b_parceiros
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'direcao'
    )
);

-- RLS Policies for b2b_contratos
CREATE POLICY "KAM can manage own contracts" ON public.b2b_contratos
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'kam' 
        AND b2b_contratos.id_kam = auth.uid()
    )
);

CREATE POLICY "Coordination full access contracts" ON public.b2b_contratos
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'coordenacao'
    )
);

CREATE POLICY "Direction read contracts" ON public.b2b_contratos
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'direcao'
    )
);

-- RLS Policies for b2b_atividades
CREATE POLICY "KAM can manage own activities" ON public.b2b_atividades
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'kam' 
        AND b2b_atividades.id_kam = auth.uid()
    )
);

CREATE POLICY "Coordination full access activities" ON public.b2b_atividades
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'coordenacao'
    )
);

CREATE POLICY "Direction read activities" ON public.b2b_atividades
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'direcao'
    )
);

-- RLS Policies for parametros_b2b
CREATE POLICY "Direction full access parameters" ON public.parametros_b2b
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'direcao'
    )
);

CREATE POLICY "All can read parameters" ON public.parametros_b2b
FOR SELECT USING (true);

-- RLS Policies for ausencias
CREATE POLICY "Coordination full access absences" ON public.ausencias
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'coordenacao'
    )
);

CREATE POLICY "Direction read absences" ON public.ausencias
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'direcao'
    )
);

-- RLS Policies for substituicoes
CREATE POLICY "Coordination full access substitutions" ON public.substituicoes
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'coordenacao'
    )
);

CREATE POLICY "Direction read substitutions" ON public.substituicoes
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles p 
        WHERE p.user_id = auth.uid() 
        AND p.role = 'direcao'
    )
);

-- RPC: b2b_simular
CREATE OR REPLACE FUNCTION public.b2b_simular(cma_kwh_input INTEGER, duracao_meses_input INTEGER, margem_k_input INTEGER)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    cma_calculated NUMERIC;
    p_calculated NUMERIC;
    c_calculated NUMERIC;
    t_current NUMERIC;
    comissao_total NUMERIC;
    result JSON;
BEGIN
    -- Get current t_base from active parameters
    SELECT t_base INTO t_current
    FROM parametros_b2b 
    WHERE ativo = true 
    ORDER BY created_at DESC 
    LIMIT 1;
    
    IF t_current IS NULL THEN
        RAISE EXCEPTION 'No active parameters found';
    END IF;
    
    -- Calculate values according to formula
    cma_calculated := cma_kwh_input * (duracao_meses_input::NUMERIC / 12);
    p_calculated := cma_calculated / 1000;
    c_calculated := p_calculated * margem_k_input;
    comissao_total := c_calculated * t_current;
    
    -- Build result JSON
    result := json_build_object(
        'CMA', cma_calculated,
        'P', p_calculated,
        'C', c_calculated,
        'T', t_current,
        'comissao_total', comissao_total
    );
    
    RETURN result;
END;
$$;

-- RPC: b2b_contrato_create (Fixed parameter order - all parameters with defaults at the end)
CREATE OR REPLACE FUNCTION public.b2b_contrato_create(
    id_kam_input UUID,
    origem_input TEXT,
    cma_kwh_input INTEGER,
    duracao_meses_input INTEGER,
    margem_k_input INTEGER,
    id_parceiro_input UUID DEFAULT NULL,
    is_substituicao_input BOOLEAN DEFAULT false,
    id_comercial_original_input UUID DEFAULT NULL,
    id_kam_substituto_input UUID DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    simulation_result JSON;
    comissao_value NUMERIC;
    new_contract_id UUID;
    result JSON;
BEGIN
    -- Calculate commission using simulation
    simulation_result := public.b2b_simular(cma_kwh_input, duracao_meses_input, margem_k_input);
    comissao_value := (simulation_result->>'comissao_total')::NUMERIC;
    
    -- Insert contract
    INSERT INTO b2b_contratos (
        id_kam,
        id_parceiro,
        origem,
        cma_kwh,
        duracao_meses,
        margem_k,
        comissao_calculada,
        is_substituicao,
        id_comercial_original,
        id_kam_substituto
    ) VALUES (
        id_kam_input,
        id_parceiro_input,
        origem_input::b2b_contrato_origem,
        cma_kwh_input,
        duracao_meses_input,
        margem_k_input,
        comissao_value,
        is_substituicao_input,
        id_comercial_original_input,
        id_kam_substituto_input
    )
    RETURNING id INTO new_contract_id;
    
    -- Return the created contract
    SELECT row_to_json(c.*) INTO result
    FROM b2b_contratos c
    WHERE c.id = new_contract_id;
    
    RETURN result;
END;
$$;

-- RPC: b2b_atividade_add
CREATE OR REPLACE FUNCTION public.b2b_atividade_add(
    id_parceiro_input UUID,
    descricao_input TEXT,
    tipo_input TEXT,
    id_kam_input UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_activity_id UUID;
    result JSON;
BEGIN
    -- Insert activity
    INSERT INTO b2b_atividades (
        id_parceiro,
        descricao,
        tipo,
        id_kam
    ) VALUES (
        id_parceiro_input,
        descricao_input,
        tipo_input::b2b_atividade_tipo,
        id_kam_input
    )
    RETURNING id INTO new_activity_id;
    
    -- Return the created activity
    SELECT row_to_json(a.*) INTO result
    FROM b2b_atividades a
    WHERE a.id = new_activity_id;
    
    RETURN result;
END;
$$;

-- RPC: substituicao_ativar
CREATE OR REPLACE FUNCTION public.substituicao_ativar(
    id_comercial_input UUID,
    id_kam_input UUID,
    data_inicio_input DATE,
    data_fim_input DATE,
    motivo_input TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_ausencia_id UUID;
    new_substituicao_id UUID;
    result JSON;
BEGIN
    -- Create absence
    INSERT INTO ausencias (
        id_comercial,
        data_inicio,
        data_fim,
        motivo,
        status
    ) VALUES (
        id_comercial_input,
        data_inicio_input,
        data_fim_input,
        motivo_input,
        'ativa'
    )
    RETURNING id INTO new_ausencia_id;
    
    -- Create substitution linked to absence
    INSERT INTO substituicoes (
        id_ausencia,
        id_kam_substituto,
        ativo
    ) VALUES (
        new_ausencia_id,
        id_kam_input,
        true
    )
    RETURNING id INTO new_substituicao_id;
    
    -- Return the created substitution with absence data
    SELECT json_build_object(
        'substituicao_id', s.id,
        'ausencia_id', a.id,
        'id_comercial', a.id_comercial,
        'id_kam_substituto', s.id_kam_substituto,
        'data_inicio', a.data_inicio,
        'data_fim', a.data_fim,
        'motivo', a.motivo,
        'ativo', s.ativo
    ) INTO result
    FROM substituicoes s
    JOIN ausencias a ON s.id_ausencia = a.id
    WHERE s.id = new_substituicao_id;
    
    RETURN result;
END;
$$;

-- RPC: substituicao_encerrar
CREATE OR REPLACE FUNCTION public.substituicao_encerrar(id_substituicao_input UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    ausencia_id_to_update UUID;
    result JSON;
BEGIN
    -- Get the ausencia_id from the substitution
    SELECT id_ausencia INTO ausencia_id_to_update
    FROM substituicoes
    WHERE id = id_substituicao_input;
    
    IF ausencia_id_to_update IS NULL THEN
        RAISE EXCEPTION 'Substitution not found';
    END IF;
    
    -- Update substitution to inactive
    UPDATE substituicoes
    SET ativo = false
    WHERE id = id_substituicao_input;
    
    -- Update absence to closed
    UPDATE ausencias
    SET status = 'encerrada'
    WHERE id = ausencia_id_to_update;
    
    -- Return updated data
    SELECT json_build_object(
        'substituicao_id', s.id,
        'ausencia_id', a.id,
        'status', a.status,
        'ativo', s.ativo
    ) INTO result
    FROM substituicoes s
    JOIN ausencias a ON s.id_ausencia = a.id
    WHERE s.id = id_substituicao_input;
    
    RETURN result;
END;
$$;