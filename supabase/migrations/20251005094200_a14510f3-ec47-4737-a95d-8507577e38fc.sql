-- Test Comercial Flow - Check if commercial users exist
insert into public.testes_fluxo (tipo, resultado, detalhes)
values (
  'comercial',
  case
    when exists (
      select 1 
      from profiles p
      where p.role = 'comercial' and p.estado = 'ativo'
    )
    then 'sucesso'
    else 'falha'
  end,
  jsonb_build_object(
    'check', 'Comerciais ativos existem no sistema',
    'tabela', 'profiles',
    'timestamp', now()
  )
);