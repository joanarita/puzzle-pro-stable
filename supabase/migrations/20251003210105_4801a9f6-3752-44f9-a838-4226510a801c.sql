-- 1. Add loja_id column if necessary
alter table missoes_estrategicas
  add column if not exists loja_id uuid references lojas(id);

-- 2. Ensure new fields are present
alter table missoes_estrategicas
  add column if not exists publico_alvo varchar(20) not null default 'todos',
  add column if not exists metrica varchar(50) not null default 'contratos',
  add column if not exists meta_valor numeric not null default 0,
  add column if not exists recompensa_tipo varchar(20) not null default 'puzzle',
  add column if not exists recompensa_valor numeric default 0,
  add column if not exists data_inicio date,
  add column if not exists data_fim date,
  add column if not exists ativa boolean default true;

-- 3. Update schema cache
NOTIFY pgrst, 'reload schema';