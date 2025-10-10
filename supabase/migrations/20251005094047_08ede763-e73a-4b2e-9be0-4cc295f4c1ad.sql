-- Create table for flow test results
create table if not exists public.testes_fluxo (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('comercial','kam','coordenacao','direcao')),
  resultado text not null check (resultado in ('sucesso','falha')),
  detalhes jsonb default '{}'::jsonb,
  criado_em timestamp with time zone default now()
);

-- Enable RLS
alter table public.testes_fluxo enable row level security;

-- Direction can view all test results
create policy "Direction can view all flow tests"
  on public.testes_fluxo
  for select
  using (
    exists (
      select 1 from public.profiles
      where user_id = auth.uid() and role = 'direcao'
    )
  );

-- Coordination can view all test results
create policy "Coordination can view all flow tests"
  on public.testes_fluxo
  for select
  using (
    exists (
      select 1 from public.profiles
      where user_id = auth.uid() and role in ('coordenacao', 'direcao')
    )
  );

-- System can insert test results
create policy "System can create flow test results"
  on public.testes_fluxo
  for insert
  with check (true);

-- Add index for faster queries
create index if not exists idx_testes_fluxo_tipo on public.testes_fluxo(tipo);
create index if not exists idx_testes_fluxo_resultado on public.testes_fluxo(resultado);
create index if not exists idx_testes_fluxo_criado_em on public.testes_fluxo(criado_em desc);