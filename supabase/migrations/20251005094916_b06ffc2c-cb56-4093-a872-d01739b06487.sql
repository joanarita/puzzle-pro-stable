-- Create function to execute all flow tests
create or replace function public.executar_testes_fluxo()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_results jsonb := '[]'::jsonb;
  v_result jsonb;
begin
  -- Execute coordination mission flow test
  begin
    select validate_coordination_mission_flow() into v_result;
    v_results := v_results || jsonb_build_object('test', 'coordination', 'result', v_result);
  exception when others then
    v_results := v_results || jsonb_build_object('test', 'coordination', 'error', SQLERRM);
  end;
  
  -- Execute direction alert rules flow test
  begin
    select validate_direction_alert_rules_flow() into v_result;
    v_results := v_results || jsonb_build_object('test', 'direction', 'result', v_result);
  exception when others then
    v_results := v_results || jsonb_build_object('test', 'direction', 'error', SQLERRM);
  end;
  
  -- Execute placeholder detection test
  begin
    select detect_placeholder_texts() into v_result;
    v_results := v_results || jsonb_build_object('test', 'placeholders', 'result', v_result);
  exception when others then
    v_results := v_results || jsonb_build_object('test', 'placeholders', 'error', SQLERRM);
  end;
  
  -- Return summary of all tests
  return jsonb_build_object(
    'success', true,
    'tests_executed', jsonb_array_length(v_results),
    'results', v_results,
    'timestamp', now()
  );
end;
$$;