-- Create enhanced B2B alert processing with more comprehensive logic
CREATE OR REPLACE FUNCTION public.process_b2b_alerts_enhanced()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  alert_count integer := 0;
  kam_record RECORD;
  partner_record RECORD;
  contract_record RECORD;
  performance_record RECORD;
BEGIN
  -- 1. PIPELINE ALERTS - Stalled partners (>30 days)
  FOR partner_record IN
    SELECT p.*, pr.user_id as kam_user_id, pr.nome as kam_nome
    FROM b2b_parceiros p
    JOIN profiles pr ON pr.user_id = p.owner_kam_id
    WHERE p.estado IN ('prospeccao', 'proposta')
      AND p.created_at < (now() - interval '30 days')
      AND pr.role = 'kam'
      AND pr.estado = 'ativo'
  LOOP
    PERFORM create_b2b_alert(
      partner_record.kam_user_id,
      'pipeline',
      'Parceiro "' || partner_record.nome || '" parado há ' || 
      EXTRACT(days FROM (now() - partner_record.created_at)) || ' dias em ' || partner_record.estado,
      CASE 
        WHEN partner_record.estado = 'prospeccao' THEN 'Reagendar reunião ou enviar nova proposta'
        ELSE 'Fazer follow-up urgente da proposta enviada'
      END,
      partner_record.id,
      'parceiro',
      CASE 
        WHEN EXTRACT(days FROM (now() - partner_record.created_at)) > 60 THEN 'alta'
        ELSE 'media'
      END,
      jsonb_build_object(
        'days_stalled', EXTRACT(days FROM (now() - partner_record.created_at)),
        'partner_sector', partner_record.setor,
        'potential_kwh', partner_record.potencial_estimado_kwh
      )
    );
    alert_count := alert_count + 1;
  END LOOP;

  -- 2. DIRECT DEALS stalled (>30 days)
  FOR contract_record IN
    SELECT c.*, pr.user_id as kam_user_id, pr.nome as kam_nome,
           COALESCE(c.nome_empresa, 'Cliente Direto') as cliente_nome
    FROM b2b_contratos c
    JOIN profiles pr ON pr.user_id = c.id_kam
    WHERE c.estado IN ('prospeccao', 'proposta')
      AND c.origem = 'direto'
      AND c.created_at < (now() - interval '30 days')
      AND pr.role = 'kam'
      AND pr.estado = 'ativo'
  LOOP
    PERFORM create_b2b_alert(
      contract_record.kam_user_id,
      'pipeline',
      'Negócio direto "' || contract_record.cliente_nome || '" parado há ' || 
      EXTRACT(days FROM (now() - contract_record.created_at)) || ' dias',
      'Fazer follow-up urgente ou marcar reunião',
      contract_record.id,
      'contrato',
      CASE 
        WHEN EXTRACT(days FROM (now() - contract_record.created_at)) > 60 THEN 'alta'
        ELSE 'media'
      END,
      jsonb_build_object(
        'days_stalled', EXTRACT(days FROM (now() - contract_record.created_at)),
        'cma_kwh', contract_record.cma_kwh
      )
    );
    alert_count := alert_count + 1;
  END LOOP;

  -- 3. POST-SALE ALERTS - Contracts expiring soon
  FOR contract_record IN
    SELECT c.*, pr.user_id as kam_user_id, pr.nome as kam_nome,
           COALESCE(c.nome_empresa, p.nome, 'Cliente Direto') as cliente_nome
    FROM b2b_contratos c
    LEFT JOIN b2b_parceiros p ON p.id = c.id_parceiro
    JOIN profiles pr ON pr.user_id = c.id_kam
    WHERE c.estado = 'ganho'
      AND c.created_at + (c.duracao_meses || ' months')::interval < (now() + interval '60 days')
      AND c.created_at + (c.duracao_meses || ' months')::interval > now()
      AND pr.role = 'kam'
      AND pr.estado = 'ativo'
  LOOP
    PERFORM create_b2b_alert(
      contract_record.kam_user_id,
      'pos_venda',
      'Contrato "' || contract_record.cliente_nome || '" expira em ' || 
      EXTRACT(days FROM (contract_record.created_at + (contract_record.duracao_meses || ' months')::interval - now())) || ' dias',
      'Preparar proposta de renovação e agendar reunião',
      contract_record.id,
      'contrato',
      'alta',
      jsonb_build_object(
        'days_to_expiry', EXTRACT(days FROM (contract_record.created_at + (contract_record.duracao_meses || ' months')::interval - now())),
        'contract_value_kwh', contract_record.cma_kwh
      )
    );
    alert_count := alert_count + 1;
  END LOOP;

  -- 4. STRATEGIC ALERTS - Portfolio concentration  
  FOR kam_record IN
    SELECT pr.user_id, pr.nome
    FROM profiles pr
    WHERE pr.role = 'kam' AND pr.estado = 'ativo'
  LOOP
    WITH partner_stats AS (
      SELECT 
        COUNT(*) as total_partners,
        SUM(CASE WHEN p.estado = 'fechado_ganho' THEN p.potencial_estimado_kwh ELSE 0 END) as total_kwh
      FROM b2b_parceiros p
      WHERE p.owner_kam_id = kam_record.user_id
    ),
    top_partners AS (
      SELECT SUM(potencial_estimado_kwh) as top_2_kwh
      FROM (
        SELECT potencial_estimado_kwh
        FROM b2b_parceiros
        WHERE owner_kam_id = kam_record.user_id 
          AND estado = 'fechado_ganho'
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
    INTO performance_record;

    IF performance_record.concentration_pct > 70 AND performance_record.total_partners >= 3 THEN
      PERFORM create_b2b_alert(
        kam_record.user_id,
        'estrategico',
        ROUND(performance_record.concentration_pct) || '% da tua produção vem de apenas 2 parceiros',
        'Diversificar portfolio com novos parceiros de setores diferentes',
        NULL,
        'geral',
        'media',
        jsonb_build_object(
          'concentration_percentage', performance_record.concentration_pct,
          'total_partners', performance_record.total_partners,
          'diversification_needed', true
        )
      );
      alert_count := alert_count + 1;
    END IF;
  END LOOP;

  RETURN alert_count;
END;
$$;