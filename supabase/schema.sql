-- =============================================================================
-- LIFEQUEST 9.0 — SUPABASE POSTGRESQL SCHEMA WITH ROW LEVEL SECURITY (RLS)
-- Run this script once in your Supabase SQL Editor.
-- All tables enforce strict per-user isolation: auth.uid() = user_id
-- =============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger function for updated_at
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PRIMARY ATOMIC CLOUD SYNC TABLE (Snapshot + Realtime across devices)
-- -----------------------------------------------------------------------------
create table if not exists public.lifequest_user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state_json jsonb not null default '{}'::jsonb,
  schema_version integer not null default 9,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.lifequest_user_state enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.lifequest_user_state to authenticated;

drop policy if exists "Users read own state" on public.lifequest_user_state;
create policy "Users read own state"
  on public.lifequest_user_state for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own state" on public.lifequest_user_state;
create policy "Users insert own state"
  on public.lifequest_user_state for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own state" on public.lifequest_user_state;
create policy "Users update own state"
  on public.lifequest_user_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own state" on public.lifequest_user_state;
create policy "Users delete own state"
  on public.lifequest_user_state for delete
  using (auth.uid() = user_id);

drop trigger if exists trg_lifequest_user_state_updated on public.lifequest_user_state;
create trigger trg_lifequest_user_state_updated
  before update on public.lifequest_user_state
  for each row execute function public.handle_updated_at();

-- Enable Realtime updates on primary sync table (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'lifequest_user_state'
  ) then
    alter publication supabase_realtime add table public.lifequest_user_state;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 2. NORMALIZED DOMAIN TABLES (All protected by strict RLS)
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'PLAYER ONE',
  avatar text not null default '⚔️',
  title text not null default 'Life Architect',
  join_date date not null default current_date,
  total_xp integer not null default 0,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.daily_activities (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'Other',
  priority text not null default 'Medium',
  planned_date date not null,
  start_time text,
  deadline text,
  expected_duration integer not null default 60,
  actual_duration integer not null default 0,
  difficulty text not null default 'Medium',
  xp_reward integer not null default 25,
  recurring text not null default 'none',
  status text not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.habits (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  icon text not null default 'Sunrise',
  category text not null default 'Personal Development',
  frequency text not null default 'daily',
  xp_reward integer not null default 20,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.habit_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id text not null,
  completed_date date not null,
  status text not null default 'completed',
  primary key (user_id, habit_id, completed_date)
);

create table if not exists public.discipline_records (
  user_id uuid primary key references auth.users(id) on delete cascade,
  start_date date not null default current_date,
  longest_streak integer not null default 0,
  total_successful_days integer not null default 0,
  total_resets integer not null default 0,
  check_in_dates jsonb not null default '[]'::jsonb,
  reset_dates jsonb not null default '[]'::jsonb,
  milestones_unlocked jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.discipline_history (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_date timestamptz not null,
  action text not null,
  note text,
  previous_streak integer,
  milestone_days integer,
  primary key (user_id, id)
);

create table if not exists public.goals (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'Personal Development',
  start_date date not null default current_date,
  deadline date,
  target_value numeric not null default 100,
  current_value numeric not null default 0,
  unit text not null default '%',
  status text not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.goal_milestones (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id text not null,
  title text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.money_ideas (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text,
  priority text not null default 'Medium',
  status text not null default 'New idea',
  target_date date,
  notes text not null default '',
  is_favorite boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.motivation_quotes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  author text,
  category text,
  notes text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.loop_breaker_patterns (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default 'Other',
  response_notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.loop_breaker_episodes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  pattern_id text not null,
  title text not null,
  description text not null default '',
  category text not null default 'Other',
  trigger_text text not null default '',
  intensity integer not null default 5,
  duration_minutes integer not null default 10,
  repetitions integer not null default 1,
  recognized boolean not null default true,
  redirected boolean not null default false,
  redirection_action text not null default '',
  notes text not null default '',
  episode_date date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.awareness_reviews (
  user_id uuid not null references auth.users(id) on delete cascade,
  review_date date not null,
  data jsonb not null default '{}'::jsonb,
  saved_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, review_date)
);

create table if not exists public.journal_entries (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  content text not null default '',
  tags jsonb not null default '[]'::jsonb,
  is_draft boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.daily_reflections (
  user_id uuid not null references auth.users(id) on delete cascade,
  reflection_date date not null,
  data jsonb not null default '{}'::jsonb,
  saved_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, reflection_date)
);

create table if not exists public.focus_sessions (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'focus',
  duration_minutes integer not null default 25,
  xp_earned integer not null default 25,
  label text not null default '',
  session_date date not null default current_date,
  completed_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

create table if not exists public.xp_transactions (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  source text not null,
  source_id text not null,
  description text not null default '',
  tx_date date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id),
  unique (user_id, source, source_id)
);

create table if not exists public.achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, achievement_id)
);

-- Enable RLS across all normalized domain tables
do $$
declare
  tbl text;
  tbls text[] := array[
    'profiles', 'daily_activities', 'habits', 'habit_completions',
    'discipline_records', 'discipline_history', 'goals', 'goal_milestones',
    'money_ideas', 'motivation_quotes', 'loop_breaker_patterns',
    'loop_breaker_episodes', 'awareness_reviews', 'journal_entries',
    'daily_reflections', 'focus_sessions', 'xp_transactions', 'achievements'
  ];
begin
  foreach tbl in array tbls loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "owner_all" on public.%I;', tbl);
    execute format(
      'create policy "owner_all" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl
    );
  end loop;
end $$;
