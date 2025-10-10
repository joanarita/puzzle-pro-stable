-- Enable pg_cron extension for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create alert rules table
CREATE TABLE IF NOT EXISTS public.regras_alertas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo text NOT NULL,
    descricao text,
    funcao_metrica text NOT NULL,
    parametros jsonb,
    condicao text NOT NULL CHECK (condicao IN ('<', '>', '=', '<=', '>=')),
    valor numeric NOT NULL,
    periodo text,
    nivel_visibilidade text NOT NULL CHECK (nivel_visibilidade IN ('comercial', 'kam', 'coordenacao', 'direcao')),
    prioridade text NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta', 'critica')),
    tipo text NOT NULL CHECK (tipo IN ('alerta', 'tarefa', 'notificacao')),
    ativo boolean DEFAULT true,
    criado_por uuid REFERENCES auth.users(id),
    criado_em timestamp with time zone DEFAULT now(),
    atualizado_em timestamp with time zone DEFAULT now()
);

-- Enable RLS on regras_alertas
ALTER TABLE public.regras_alertas ENABLE ROW LEVEL SECURITY;

-- RLS Policies for regras_alertas
CREATE POLICY "Direction can manage all alert rules"
ON public.regras_alertas
FOR ALL
TO authenticated
USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'direcao'
))
WITH CHECK (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'direcao'
));

CREATE POLICY "Everyone can view active rules"
ON public.regras_alertas
FOR SELECT
TO authenticated
USING (ativo = true);

-- Create generated alerts table
CREATE TABLE IF NOT EXISTS public.alertas_gerados (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    regra_id uuid REFERENCES regras_alertas(id) ON DELETE CASCADE,
    titulo text NOT NULL,
    mensagem text,
    utilizador_destino uuid,
    loja_id uuid,
    estado text DEFAULT 'ativo' CHECK (estado IN ('ativo', 'resolvido', 'escalado', 'ignorado')),
    nivel_visibilidade text NOT NULL CHECK (nivel_visibilidade IN ('comercial', 'kam', 'coordenacao', 'direcao')),
    prioridade text NOT NULL CHECK (prioridade IN ('baixa', 'media', 'alta', 'critica')),
    tipo text NOT NULL CHECK (tipo IN ('alerta', 'tarefa', 'notificacao')),
    criado_em timestamp with time zone DEFAULT now(),
    resolvido_em timestamp with time zone,
    resolvido_por uuid
);

-- Enable RLS on alertas_gerados
ALTER TABLE public.alertas_gerados ENABLE ROW LEVEL SECURITY;

-- RLS Policies for alertas_gerados
CREATE POLICY "Users can view own generated alerts"
ON public.alertas_gerados
FOR SELECT
TO authenticated
USING (
    utilizador_destino = auth.uid() OR
    (nivel_visibilidade = 'coordenacao' AND EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.user_id = auth.uid() 
        AND profiles.role IN ('coordenacao', 'direcao')
    )) OR
    (nivel_visibilidade = 'direcao' AND EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.user_id = auth.uid() 
        AND profiles.role = 'direcao'
    ))
);

CREATE POLICY "Users can update own generated alerts"
ON public.alertas_gerados
FOR UPDATE
TO authenticated
USING (utilizador_destino = auth.uid())
WITH CHECK (utilizador_destino = auth.uid());

CREATE POLICY "Coordination can manage all generated alerts"
ON public.alertas_gerados
FOR ALL
TO authenticated
USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('coordenacao', 'direcao')
));

-- Create alert engine execution function
CREATE OR REPLACE FUNCTION public.motor_exec_alertas()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
    r record;
    v_result numeric;
    v_query text;
    v_param_values text[];
    v_param_key text;
    v_param_value text;
    alertas_criados integer := 0;
    regras_processadas integer := 0;
BEGIN
    -- Loop through all active rules
    FOR r IN SELECT * FROM regras_alertas WHERE ativo = true LOOP
        regras_processadas := regras_processadas + 1;
        
        -- Build dynamic query
        v_query := 'SELECT ' || r.funcao_metrica || '(';
        
        -- Process parameters from JSON
        v_param_values := ARRAY[]::text[];
        
        IF r.parametros IS NOT NULL THEN
            FOR v_param_key, v_param_value IN 
                SELECT key, value 
                FROM jsonb_each_text(r.parametros)
            LOOP
                -- Handle UUID parameters
                IF v_param_value ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
                    v_param_values := array_append(v_param_values, quote_literal(v_param_value) || '::uuid');
                -- Handle date parameters
                ELSIF v_param_value ~ '^\d{4}-\d{2}-\d{2}' THEN
                    v_param_values := array_append(v_param_values, quote_literal(v_param_value) || '::date');
                -- Handle numeric parameters
                ELSIF v_param_value ~ '^\d+(\.\d+)?$' THEN
                    v_param_values := array_append(v_param_values, v_param_value);
                -- Default: treat as text
                ELSE
                    v_param_values := array_append(v_param_values, quote_literal(v_param_value));
                END IF;
            END LOOP;
            
            v_query := v_query || array_to_string(v_param_values, ', ');
        END IF;
        
        v_query := v_query || ')';
        
        -- Execute metric function
        BEGIN
            EXECUTE v_query INTO v_result;
        EXCEPTION WHEN OTHERS THEN
            -- Log error but continue processing other rules
            RAISE WARNING 'Error executing rule %: %', r.titulo, SQLERRM;
            CONTINUE;
        END;
        
        -- Evaluate condition
        IF (r.condicao = '<' AND v_result < r.valor) OR
           (r.condicao = '>' AND v_result > r.valor) OR
           (r.condicao = '=' AND v_result = r.valor) OR
           (r.condicao = '<=' AND v_result <= r.valor) OR
           (r.condicao = '>=' AND v_result >= r.valor) THEN
            
            -- Check if similar alert already exists (prevent duplicates)
            IF NOT EXISTS (
                SELECT 1 FROM alertas_gerados
                WHERE regra_id = r.id
                  AND estado = 'ativo'
                  AND criado_em > (now() - interval '24 hours')
            ) THEN
                -- Insert generated alert
                INSERT INTO alertas_gerados(
                    regra_id, titulo, mensagem, utilizador_destino, loja_id,
                    nivel_visibilidade, prioridade, tipo
                ) VALUES (
                    r.id,
                    r.titulo,
                    r.descricao || ' | Valor atual: ' || v_result || ' (limiar: ' || r.valor || ')',
                    (r.parametros->>'user_id')::uuid,
                    (r.parametros->>'loja_id')::uuid,
                    r.nivel_visibilidade,
                    r.prioridade,
                    r.tipo
                );
                
                alertas_criados := alertas_criados + 1;
            END IF;
        END IF;
    END LOOP;
    
    -- Return execution summary
    RETURN jsonb_build_object(
        'success', true,
        'regras_processadas', regras_processadas,
        'alertas_criados', alertas_criados,
        'timestamp', now()
    );
END;
$$;

-- Insert example rules
INSERT INTO public.regras_alertas(titulo, descricao, funcao_metrica, parametros, condicao, valor, periodo, nivel_visibilidade, prioridade, tipo)
VALUES 
    ('Loja abaixo da meta B2C', 
     'A loja está com produção inferior a 50% da meta mensal', 
     'metr_producao_b2c_percent_meta', 
     '{"loja_id":"00000000-0000-0000-0000-000000000000", "p_data":"2025-01-01"}', 
     '<', 50, '15 dias', 
     'coordenacao', 'media', 'alerta'),
    
    ('KAM em atraso crítico', 
     'O KAM tem mais de 3 tarefas vencidas', 
     'metr_tarefas_vencidas', 
     '{"p_user":"00000000-0000-0000-0000-000000000000"}', 
     '>', 3, '7 dias', 
     'coordenacao', 'alta', 'alerta'),
     
    ('Alta conversão MGM', 
     'Comercial atingiu taxa de conversão superior a 80%', 
     'metr_taxa_conversao_mgm', 
     '{"p_comercial":"00000000-0000-0000-0000-000000000000", "p_data":"2025-01-01"}', 
     '>', 80, '30 dias', 
     'comercial', 'baixa', 'notificacao');

-- Schedule automatic execution every hour
SELECT cron.schedule(
    'motor_alertas_hourly',
    '0 * * * *',
    $$
    SELECT public.motor_exec_alertas();
    $$
);