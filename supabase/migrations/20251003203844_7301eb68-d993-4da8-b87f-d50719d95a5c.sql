-- Create mission progress table (if not exists)
create table if not exists public.missoes_progresso (
  id uuid primary key default gen_random_uuid(),
  missao_id uuid references public.missoes_estrategicas(id) on delete cascade not null,
  user_id uuid not null,
  progresso_atual numeric default 0 check (progresso_atual >= 0),
  concluida boolean default false,
  data_conclusao timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(missao_id, user_id)
);

-- Create campaign progress table (if not exists)
create table if not exists public.campanhas_progresso (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid references public.campanhas(id) on delete cascade not null,
  user_id uuid not null,
  progresso_atual numeric default 0 check (progresso_atual >= 0),
  concluida boolean default false,
  data_conclusao timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(campanha_id, user_id)
);

-- Create indexes for better query performance
create index if not exists idx_missoes_progresso_user on public.missoes_progresso(user_id);
create index if not exists idx_missoes_progresso_missao on public.missoes_progresso(missao_id);
create index if not exists idx_missoes_progresso_concluida on public.missoes_progresso(concluida);

create index if not exists idx_campanhas_progresso_user on public.campanhas_progresso(user_id);
create index if not exists idx_campanhas_progresso_campanha on public.campanhas_progresso(campanha_id);
create index if not exists idx_campanhas_progresso_concluida on public.campanhas_progresso(concluida);

-- Create trigger function for updated_at (if not exists)
create or replace function public.handle_missoes_campanhas_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create triggers for updated_at
drop trigger if exists set_missoes_progresso_updated_at on public.missoes_progresso;
create trigger set_missoes_progresso_updated_at
  before update on public.missoes_progresso
  for each row
  execute function public.handle_missoes_campanhas_updated_at();

drop trigger if exists set_campanhas_progresso_updated_at on public.campanhas_progresso;
create trigger set_campanhas_progresso_updated_at
  before update on public.campanhas_progresso
  for each row
  execute function public.handle_missoes_campanhas_updated_at();

-- Enable RLS
alter table public.missoes_progresso enable row level security;
alter table public.campanhas_progresso enable row level security;

-- RLS Policies for missoes_progresso
create policy "Users can view own mission progress"
  on public.missoes_progresso for select
  using (auth.uid()::text = user_id::text);

create policy "Users can insert own mission progress"
  on public.missoes_progresso for insert
  with check (auth.uid()::text = user_id::text);

create policy "Users can update own mission progress"
  on public.missoes_progresso for update
  using (auth.uid()::text = user_id::text);

create policy "System can manage mission progress"
  on public.missoes_progresso for all
  using (true);

create policy "Coordination can view all mission progress"
  on public.missoes_progresso for select
  using (exists (
    select 1 from public.profiles
    where profiles.user_id = auth.uid()
    and profiles.role in ('coordenacao', 'direcao')
  ));

-- RLS Policies for campanhas_progresso
create policy "Users can view own campaign progress"
  on public.campanhas_progresso for select
  using (auth.uid()::text = user_id::text);

create policy "Users can insert own campaign progress"
  on public.campanhas_progresso for insert
  with check (auth.uid()::text = user_id::text);

create policy "Users can update own campaign progress"
  on public.campanhas_progresso for update
  using (auth.uid()::text = user_id::text);

create policy "System can manage campaign progress"
  on public.campanhas_progresso for all
  using (true);

create policy "Coordination can view all campaign progress"
  on public.campanhas_progresso for select
  using (exists (
    select 1 from public.profiles
    where profiles.user_id = auth.uid()
    and profiles.role in ('coordenacao', 'direcao')
  ));