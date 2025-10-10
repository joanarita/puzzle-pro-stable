-- Tipos
do $$ begin
  create type alert_tipo as enum ('notificacao','tarefa','alerta');
exception when duplicate_object then null; end $$;

do $$ begin
  create type alert_prioridade as enum ('baixa','media','alta','critica');
exception when duplicate_object then null; end $$;

do $$ begin
  create type alert_estado as enum ('pendente','em_progresso','vencido','concluido','ignorado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type alert_nivel as enum ('comercial','coordenacao','direcao');
exception when duplicate_object then null; end $$;

-- ALERTAS/NOTIFICAÇÕES/TAREFAS (entidade única)
create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  tipo alert_tipo not null,
  titulo text not null,
  descricao text,
  prioridade alert_prioridade default 'baixa',
  estado alert_estado default 'pendente',
  nivel alert_nivel not null,
  origem_regra_id uuid,
  entidade text,
  entidade_id uuid,
  loja_id uuid references lojas(id),
  assigned_user_id uuid references profiles(id),
  assigned_team_id uuid,
  link_deep text,
  due_at timestamp with time zone,
  read_at timestamp with time zone,
  created_by uuid references profiles(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Trigger para updated_at
create or replace function set_updated_at() returns trigger as $$
begin 
  new.updated_at = now(); 
  return new; 
end; 
$$ language plpgsql;

drop trigger if exists alerts_set_updated on alerts;
create trigger alerts_set_updated before update on alerts
for each row execute procedure set_updated_at();

-- REGRAS (definidas pela Direção)
create table if not exists alert_rules (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  metrica text not null,
  condicao text not null,
  valor numeric not null,
  periodo text not null,
  filtro_nivel alert_nivel not null,
  filtro_publico text default 'todos',
  filtro_loja uuid references lojas(id),
  prioridade alert_prioridade default 'media',
  ativo boolean default true,
  created_by uuid references profiles(id),
  created_at timestamp with time zone default now()
);

-- Índices para performance
create index if not exists idx_alerts_assigned_user on alerts(assigned_user_id);
create index if not exists idx_alerts_loja on alerts(loja_id);
create index if not exists idx_alerts_nivel on alerts(nivel);
create index if not exists idx_alerts_estado on alerts(estado);
create index if not exists idx_alerts_due_at on alerts(due_at);
create index if not exists idx_alerts_created_at on alerts(created_at);
create index if not exists idx_alert_rules_ativo on alert_rules(ativo);

-- Enable RLS
alter table alerts enable row level security;
alter table alert_rules enable row level security;

-- RLS Policies para alerts
-- Utilizadores vêem alertas atribuídos a eles
create policy "Users can view assigned alerts"
on alerts for select
using (
  assigned_user_id = auth.uid()
  or (nivel = 'comercial' and exists (
    select 1 from profiles where user_id = auth.uid() and role in ('comercial', 'kam')
  ))
  or (nivel = 'coordenacao' and exists (
    select 1 from profiles where user_id = auth.uid() and role in ('coordenacao', 'direcao')
  ))
  or (nivel = 'direcao' and exists (
    select 1 from profiles where user_id = auth.uid() and role = 'direcao'
  ))
);

-- Utilizadores podem atualizar (marcar como lido) seus próprios alertas
create policy "Users can update own alerts"
on alerts for update
using (assigned_user_id = auth.uid())
with check (assigned_user_id = auth.uid());

-- Coordenação pode criar e atualizar alertas
create policy "Coordination can manage alerts"
on alerts for all
using (exists (
  select 1 from profiles 
  where user_id = auth.uid() and role in ('coordenacao', 'direcao')
))
with check (exists (
  select 1 from profiles 
  where user_id = auth.uid() and role in ('coordenacao', 'direcao')
));

-- Sistema pode inserir alertas
create policy "System can create alerts"
on alerts for insert
with check (true);

-- RLS Policies para alert_rules
-- Todos podem ver regras ativas
create policy "Everyone can view active rules"
on alert_rules for select
using (ativo = true);

-- Apenas Direção pode criar/editar regras
create policy "Direction can manage rules"
on alert_rules for all
using (exists (
  select 1 from profiles 
  where user_id = auth.uid() and role = 'direcao'
))
with check (exists (
  select 1 from profiles 
  where user_id = auth.uid() and role = 'direcao'
));