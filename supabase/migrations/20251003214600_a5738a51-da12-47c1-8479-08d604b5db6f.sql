-- ===========================================
-- Consolidação da tabela de Missões Estratégicas
-- ===========================================

create table if not exists missoes_estrategicas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  tipo varchar(20) not null, -- diaria, semanal, mensal
  publico_alvo varchar(20) not null default 'todos', -- comercial, kam, todos
  loja_id uuid references lojas(id),
  metrica varchar(50) not null default 'contratos',
  meta_valor numeric not null default 0,
  meta_tipo varchar(50) not null default 'contratos', -- garante que nunca é null
  recompensa_tipo varchar(20) not null default 'puzzle', -- dinheiro, puzzle, pontos
  recompensa_valor numeric default 0,
  data_inicio date,
  data_fim date,
  ativa boolean default true,
  created_at timestamp default now()
);

-- Garantir colunas existentes e corretas
alter table missoes_estrategicas
  add column if not exists publico_alvo varchar(20) not null default 'todos',
  add column if not exists loja_id uuid references lojas(id),
  add column if not exists metrica varchar(50) not null default 'contratos',
  add column if not exists meta_valor numeric not null default 0,
  add column if not exists meta_tipo varchar(50) not null default 'contratos',
  add column if not exists recompensa_tipo varchar(20) not null default 'puzzle',
  add column if not exists recompensa_valor numeric default 0,
  add column if not exists data_inicio date,
  add column if not exists data_fim date,
  add column if not exists ativa boolean default true,
  add column if not exists created_at timestamp default now();

-- ===========================================
-- Consolidação da tabela de Campanhas
-- ===========================================

create table if not exists campanhas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  tipo varchar(20) not null, -- competitiva, colaborativa
  publico_alvo varchar(20) not null default 'todos',
  loja_id uuid references lojas(id),
  metrica varchar(50) not null default 'contratos',
  meta_valor numeric not null default 0,
  criterio_vitoria varchar(50) default 'maior_contratos',
  recompensa_tipo varchar(20) not null default 'puzzle', -- dinheiro, puzzle, pontos
  recompensa_valor numeric default 0,
  data_inicio date,
  data_fim date,
  ativa boolean default true,
  created_at timestamp default now()
);

-- Garantir colunas existentes e corretas
alter table campanhas
  add column if not exists publico_alvo varchar(20) not null default 'todos',
  add column if not exists loja_id uuid references lojas(id),
  add column if not exists metrica varchar(50) not null default 'contratos',
  add column if not exists meta_valor numeric not null default 0,
  add column if not exists criterio_vitoria varchar(50) default 'maior_contratos',
  add column if not exists recompensa_tipo varchar(20) not null default 'puzzle',
  add column if not exists recompensa_valor numeric default 0,
  add column if not exists data_inicio date,
  add column if not exists data_fim date,
  add column if not exists ativa boolean default true,
  add column if not exists created_at timestamp default now();

-- ===========================================
-- Refresh do schema cache do Supabase
-- ===========================================
NOTIFY pgrst, 'reload schema';