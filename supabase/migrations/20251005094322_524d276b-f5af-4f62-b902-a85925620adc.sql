-- Insert KAM flow test
insert into public.testes_fluxo (tipo, resultado, detalhes)
values (
  'kam',
  case
    when exists (
      select 1
      from b2b_parceiros b
      join profiles p on b.owner_kam_id = p.user_id
      where p.role = 'kam' and p.estado = 'ativo'
    )
    then 'sucesso'
    else 'falha'
  end,
  jsonb_build_object(
    'check', 'Parceiro B2B válido com KAM associado',
    'tabela', 'b2b_parceiros'
  )
);