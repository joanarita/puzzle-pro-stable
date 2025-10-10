-- Drop existing table and recreate with correct structure
drop table if exists public.puzzle_progress cascade;

-- Create puzzle_progress table with correct structure
create table public.puzzle_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key date not null,
  piece_number smallint not null check (piece_number between 1 and 20),
  source_type text check (source_type in ('comissao','missao','campanha','bonus')),
  source_ref uuid,
  unlocked_at timestamptz not null default now(),
  unique (user_id, month_key, piece_number)
);

-- Create indexes
create index idx_puzzle_progress_user_month 
  on public.puzzle_progress(user_id, month_key);

create index idx_puzzle_progress_unlocked 
  on public.puzzle_progress(unlocked_at desc);

-- Enable RLS
alter table public.puzzle_progress enable row level security;

-- Users can view their own progress
create policy "pp_select_own" on public.puzzle_progress
  for select using (auth.uid() = user_id);

-- Users can modify their own progress
create policy "pp_modify_own" on public.puzzle_progress
  for all using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);