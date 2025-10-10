-- Create function to validate coordination mission flow
create or replace function public.validate_coordination_mission_flow()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resultado text;
  v_detalhes jsonb;
  v_mission_count int;
begin
  -- Check if missions exist created by coordination or direction
  select count(*) into v_mission_count
  from missoes_estrategicas m
  join profiles p on m.criado_por = p.user_id
  where p.role in ('direcao', 'coordenacao');
  
  -- Determine result
  if v_mission_count > 0 then
    v_resultado := 'sucesso';
    v_detalhes := jsonb_build_object(
      'check', 'Missão estratégica ativa e atribuída corretamente',
      'tabela', 'missoes_estrategicas',
      'missoes_encontradas', v_mission_count,
      'timestamp', now()
    );
  else
    v_resultado := 'falha';
    v_detalhes := jsonb_build_object(
      'check', 'Nenhuma missão estratégica encontrada',
      'tabela', 'missoes_estrategicas',
      'missoes_encontradas', 0,
      'timestamp', now()
    );
  end if;
  
  -- Insert test result
  insert into testes_fluxo (tipo, resultado, detalhes)
  values ('coordenacao', v_resultado, v_detalhes);
  
  -- Return result
  return jsonb_build_object(
    'resultado', v_resultado,
    'detalhes', v_detalhes
  );
end;
$$;