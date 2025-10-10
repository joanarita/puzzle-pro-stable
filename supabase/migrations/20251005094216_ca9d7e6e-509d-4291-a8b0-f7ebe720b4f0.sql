-- Test Comercial Flow
insert into public.testes_fluxo (tipo, resultado, detalhes)
values (
  'comercial',
  case
    when exists (
      select 1 
      from contratos c
      join profiles p on c.user_id = p.id
      where p.role = 'comercial' and p.estado = 'ativo'
    )
    then 'sucesso'
    else 'falha'
  end,
  jsonb_build_object(
    'check', 'Contrato associado a comercial válido',
    'tabela', 'contratos',
    'timestamp', now()
  )
);