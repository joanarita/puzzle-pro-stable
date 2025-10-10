-- Drop existing policies and tables if they exist to recreate with your exact schema
drop policy if exists "All authenticated users can read parameters" on parametros_direcao;
drop policy if exists "Direção can insert parameters" on parametros_direcao;
drop policy if exists "Direção can update parameters" on parametros_direcao;
drop policy if exists "Direção can read history" on parametros_historico;
drop policy if exists "System can insert history" on parametros_historico;

drop trigger if exists trg_parametro_update on parametros_direcao;
drop function if exists log_parametro_update();

drop table if exists parametros_historico;
drop table if exists parametros_direcao;

-- Recreate tables with your exact schema
create table parametros_direcao (
  id uuid primary key default uuid_generate_v4(),
  nome_parametro text not null,
  valor numeric not null,
  alterado_por uuid references auth.users (id),
  data_alteracao timestamp with time zone default now()
);

create table parametros_historico (
  id uuid primary key default uuid_generate_v4(),
  parametro_id uuid references parametros_direcao (id) on delete cascade,
  nome_parametro text not null,
  valor_antigo numeric,
  valor_novo numeric not null,
  alterado_por uuid references auth.users (id),
  data_alteracao timestamp with time zone default now()
);

-- Create trigger function
create or replace function log_parametro_update()
returns trigger as $$
begin
  insert into parametros_historico (parametro_id, nome_parametro, valor_antigo, valor_novo, alterado_por)
  values (new.id, new.nome_parametro, old.valor, new.valor, new.alterado_por);
  return new;
end;
$$ language plpgsql;

-- Create trigger
create trigger trg_parametro_update
after update on parametros_direcao
for each row
execute procedure log_parametro_update();

-- Enable RLS
alter table parametros_direcao enable row level security;
alter table parametros_historico enable row level security;

-- Create RLS policies
create policy "Direção can insert parameters" on parametros_direcao
  for insert 
  to authenticated 
  with check (
    exists (
      select 1 from profiles 
      where user_id = auth.uid() and role = 'direcao'
    )
  );

create policy "Direção can update parameters" on parametros_direcao
  for update 
  to authenticated 
  using (
    exists (
      select 1 from profiles 
      where user_id = auth.uid() and role = 'direcao'
    )
  )
  with check (
    exists (
      select 1 from profiles 
      where user_id = auth.uid() and role = 'direcao'
    )
  );

create policy "All authenticated users can read parameters" on parametros_direcao
  for select 
  to authenticated 
  using (true);

create policy "Direção can read history" on parametros_historico
  for select 
  to authenticated 
  using (
    exists (
      select 1 from profiles 
      where user_id = auth.uid() and role = 'direcao'
    )
  );

create policy "System can insert history" on parametros_historico
  for insert 
  to authenticated 
  with check (true);

-- Insert initial parameters
insert into parametros_direcao (nome_parametro, valor, alterado_por) 
values 
  ('T_BASE_EUR', 0.1, (select id from auth.users limit 1)),
  ('MARGEM_MAXIMA_PARCEIRO', 30, (select id from auth.users limit 1)),
  ('MARGEM_MINIMA_KAM', 5, (select id from auth.users limit 1)),
  ('CMA_MINIMO_KWH', 10000, (select id from auth.users limit 1)),
  ('LIMIAR_ALERTA_CONSUMO', 5000, (select id from auth.users limit 1));