-- Create function to validate direction alert rules flow
create or replace function public.validate_direction_alert_rules_flow()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resultado text;
  v_detalhes jsonb;
  v_rules_count int;
begin
  -- Check if alert rules exist created by direction
  select count(*) into v_rules_count
  from alert_rules r
  join profiles p on r.created_by = p.user_id
  where p.role = 'direcao';
  
  -- Determine result
  if v_rules_count > 0 then
    v_resultado := 'sucesso';
    v_detalhes := jsonb_build_object(
      'check', 'Regras de alerta criadas por Direção válidas',
      'tabela', 'alert_rules',
      'regras_encontradas', v_rules_count,
      'timestamp', now()
    );
  else
    v_resultado := 'falha';
    v_detalhes := jsonb_build_object(
      'check', 'Nenhuma regra de alerta encontrada criada pela Direção',
      'tabela', 'alert_rules',
      'regras_encontradas', 0,
      'timestamp', now()
    );
  end if;
  
  -- Insert test result
  insert into testes_fluxo (tipo, resultado, detalhes)
  values ('direcao', v_resultado, v_detalhes);
  
  -- Return result
  return jsonb_build_object(
    'resultado', v_resultado,
    'detalhes', v_detalhes
  );
end;
$$;