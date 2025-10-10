-- Create function to detect placeholders across the database
create or replace function public.detect_placeholder_texts()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resultado text;
  v_detalhes jsonb;
  v_placeholder_count int := 0;
  v_findings jsonb := '[]'::jsonb;
begin
  -- Check missoes_estrategicas
  with missoes_placeholders as (
    select 
      'missoes_estrategicas' as tabela,
      count(*) as count
    from missoes_estrategicas
    where titulo ilike '%lorem%' 
       or titulo ilike '%placeholder%'
       or titulo ilike '%teste%'
       or descricao ilike '%lorem%'
       or descricao ilike '%placeholder%'
  )
  select count into v_placeholder_count from missoes_placeholders;
  
  if v_placeholder_count > 0 then
    v_findings := v_findings || jsonb_build_object(
      'tabela', 'missoes_estrategicas',
      'count', v_placeholder_count
    );
  end if;
  
  -- Check campanhas_estrategicas
  with campanhas_placeholders as (
    select count(*) as count
    from campanhas_estrategicas
    where titulo ilike '%lorem%' 
       or titulo ilike '%placeholder%'
       or titulo ilike '%teste%'
       or descricao ilike '%lorem%'
       or descricao ilike '%placeholder%'
  )
  select count into v_placeholder_count from campanhas_placeholders;
  
  if v_placeholder_count > 0 then
    v_findings := v_findings || jsonb_build_object(
      'tabela', 'campanhas_estrategicas',
      'count', v_placeholder_count
    );
  end if;
  
  -- Check alerts
  with alerts_placeholders as (
    select count(*) as count
    from alerts
    where titulo ilike '%lorem%' 
       or titulo ilike '%placeholder%'
       or titulo ilike '%teste%'
       or descricao ilike '%lorem%'
       or descricao ilike '%placeholder%'
  )
  select count into v_placeholder_count from alerts_placeholders;
  
  if v_placeholder_count > 0 then
    v_findings := v_findings || jsonb_build_object(
      'tabela', 'alerts',
      'count', v_placeholder_count
    );
  end if;
  
  -- Check profiles
  with profiles_placeholders as (
    select count(*) as count
    from profiles
    where nome ilike '%lorem%' 
       or nome ilike '%placeholder%'
       or nome ilike '%teste%'
  )
  select count into v_placeholder_count from profiles_placeholders;
  
  if v_placeholder_count > 0 then
    v_findings := v_findings || jsonb_build_object(
      'tabela', 'profiles',
      'count', v_placeholder_count
    );
  end if;
  
  -- Calculate total placeholders
  select coalesce(sum((value->>'count')::int), 0) 
  into v_placeholder_count
  from jsonb_array_elements(v_findings);
  
  -- Determine result
  if v_placeholder_count = 0 then
    v_resultado := 'sucesso';
    v_detalhes := jsonb_build_object(
      'check', 'Textos de placeholder ainda presentes no sistema',
      'placeholders', 0,
      'findings', v_findings,
      'timestamp', now()
    );
  else
    v_resultado := 'falha';
    v_detalhes := jsonb_build_object(
      'check', 'Textos de placeholder ainda presentes no sistema',
      'placeholders', v_placeholder_count,
      'findings', v_findings,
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