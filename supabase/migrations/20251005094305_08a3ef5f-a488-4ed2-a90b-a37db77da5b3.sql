-- Add RLS policies for testes_fluxo table
drop policy if exists "Direction can view all flow tests" on public.testes_fluxo;
drop policy if exists "Coordination can view all flow tests" on public.testes_fluxo;
drop policy if exists "System can create flow test results" on public.testes_fluxo;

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