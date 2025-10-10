-- Ensure table exists with correct structure
create table if not exists public.testes_fluxo (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('comercial','kam','coordenacao','direcao')),
  resultado text not null check (resultado in ('sucesso','falha')),
  detalhes jsonb default '{}'::jsonb,
  criado_em timestamp with time zone default now()
);

-- Ensure RLS is enabled
alter table public.testes_fluxo enable row level security;

-- Ensure indexes exist
create index if not exists idx_testes_fluxo_tipo on public.testes_fluxo(tipo);
create index if not exists idx_testes_fluxo_resultado on public.testes_fluxo(resultado);
create index if not exists idx_testes_fluxo_criado_em on public.testes_fluxo(criado_em desc);