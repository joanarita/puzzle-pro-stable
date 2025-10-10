-- Add new columns to b2b_activities table for activity transfers
ALTER TABLE b2b_activities 
ADD COLUMN assigned_to uuid REFERENCES auth.users(id),
ADD COLUMN reassigned_from uuid REFERENCES auth.users(id),
ADD COLUMN reassignment_date timestamp with time zone NULL,
ADD COLUMN reassignment_notes text NULL;

-- Update existing activities to have assigned_to set to created_by
UPDATE b2b_activities 
SET assigned_to = created_by 
WHERE assigned_to IS NULL AND created_by IS NOT NULL;

-- Create activity transfer log table
CREATE TABLE b2b_activity_transfer_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_id uuid NOT NULL REFERENCES b2b_activities(id) ON DELETE CASCADE,
    kam_origem uuid NOT NULL REFERENCES auth.users(id),
    kam_destino uuid NOT NULL REFERENCES auth.users(id),
    transferido_por uuid NOT NULL REFERENCES auth.users(id),
    motivo text,
    created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on transfer log table
ALTER TABLE b2b_activity_transfer_log ENABLE ROW LEVEL SECURITY;

-- RLS policies for transfer log
CREATE POLICY "Coordination can view all transfer logs" 
ON b2b_activity_transfer_log 
FOR SELECT 
USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('coordenacao', 'direcao')
));

CREATE POLICY "System can create transfer logs" 
ON b2b_activity_transfer_log 
FOR INSERT 
WITH CHECK (true);

-- Function to transfer activities between KAMs
CREATE OR REPLACE FUNCTION transfer_activities(
    p_kam_origem uuid,
    p_kam_destino uuid,
    p_activity_ids uuid[] DEFAULT NULL,
    p_motivo text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_count_transferred integer := 0;
    v_activity_id uuid;
    v_current_user uuid;
    v_transfer_logs jsonb[] := '{}';
BEGIN
    -- Check if current user is coordination or direction
    SELECT user_id INTO v_current_user FROM profiles 
    WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao');
    
    IF v_current_user IS NULL THEN
        RAISE EXCEPTION 'Apenas coordenação e direção podem transferir atividades';
    END IF;

    -- Validate KAMs exist and are active
    IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE user_id = p_kam_origem AND role = 'kam' AND estado = 'ativo'
    ) THEN
        RAISE EXCEPTION 'KAM de origem não existe ou não está ativo';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE user_id = p_kam_destino AND role = 'kam' AND estado = 'ativo'
    ) THEN
        RAISE EXCEPTION 'KAM de destino não existe ou não está ativo';
    END IF;

    -- If specific activity IDs provided, transfer only those
    IF p_activity_ids IS NOT NULL THEN
        FOR v_activity_id IN SELECT unnest(p_activity_ids)
        LOOP
            -- Update the activity
            UPDATE b2b_activities 
            SET 
                assigned_to = p_kam_destino,
                reassigned_from = p_kam_origem,
                reassignment_date = now(),
                reassignment_notes = p_motivo,
                updated_at = now()
            WHERE id = v_activity_id 
            AND assigned_to = p_kam_origem
            AND status IN ('pendente', 'em_andamento');

            IF FOUND THEN
                v_count_transferred := v_count_transferred + 1;
                
                -- Create transfer log
                INSERT INTO b2b_activity_transfer_log (
                    activity_id, kam_origem, kam_destino, transferido_por, motivo
                ) VALUES (
                    v_activity_id, p_kam_origem, p_kam_destino, v_current_user, p_motivo
                );
                
                v_transfer_logs := v_transfer_logs || jsonb_build_object(
                    'activity_id', v_activity_id,
                    'transferred', true
                );
            END IF;
        END LOOP;
    ELSE
        -- Transfer all pending/active activities from origem to destino
        UPDATE b2b_activities 
        SET 
            assigned_to = p_kam_destino,
            reassigned_from = p_kam_origem,
            reassignment_date = now(),
            reassignment_notes = p_motivo,
            updated_at = now()
        WHERE assigned_to = p_kam_origem 
        AND status IN ('pendente', 'em_andamento');

        GET DIAGNOSTICS v_count_transferred = ROW_COUNT;

        -- Create transfer logs for all transferred activities
        INSERT INTO b2b_activity_transfer_log (
            activity_id, kam_origem, kam_destino, transferido_por, motivo
        )
        SELECT 
            id, p_kam_origem, p_kam_destino, v_current_user, p_motivo
        FROM b2b_activities 
        WHERE assigned_to = p_kam_destino 
        AND reassigned_from = p_kam_origem
        AND reassignment_date > (now() - interval '1 minute');
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'transferred_count', v_count_transferred,
        'kam_origem', p_kam_origem,
        'kam_destino', p_kam_destino,
        'transfer_logs', v_transfer_logs
    );
END;
$$;

-- Function to get activity transfer statistics
CREATE OR REPLACE FUNCTION get_activity_transfer_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_stats jsonb;
BEGIN
    -- Check if user is coordination or direction
    IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE user_id = auth.uid() AND role IN ('coordenacao', 'direcao')
    ) THEN
        RAISE EXCEPTION 'Acesso negado';
    END IF;

    SELECT jsonb_build_object(
        'total_transfers', COUNT(*),
        'last_30_days', COUNT(*) FILTER (WHERE created_at > now() - interval '30 days'),
        'by_kam', jsonb_agg(
            jsonb_build_object(
                'kam_origem', po.nome,
                'kam_destino', pd.nome,
                'count', kam_transfers.transfer_count
            )
        )
    ) INTO v_stats
    FROM (
        SELECT 
            kam_origem, 
            kam_destino, 
            COUNT(*) as transfer_count
        FROM b2b_activity_transfer_log
        WHERE created_at > now() - interval '30 days'
        GROUP BY kam_origem, kam_destino
    ) kam_transfers
    LEFT JOIN profiles po ON po.user_id = kam_transfers.kam_origem
    LEFT JOIN profiles pd ON pd.user_id = kam_transfers.kam_destino;

    RETURN COALESCE(v_stats, '{"total_transfers": 0, "last_30_days": 0, "by_kam": []}'::jsonb);
END;
$$;