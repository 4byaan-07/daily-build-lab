-- Recall Garden — Supabase schema
-- Run this once in Supabase Dashboard → SQL Editor → New query → Run.
-- Every table has Row Level Security ON: a signed-in user can only
-- read/write rows where user_id = their own auth.uid(). Nobody can
-- see another user's notes, decks or progress — not even with the
-- public anon key.

create extension if not exists pgcrypto;

-- ---------- profiles (one row per signed-in user) ----------
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  email       text check (char_length(email) <= 160),
  avatar_url  text check (char_length(avatar_url) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- decks (imported notes -> MCQ decks) ----------
create table if not exists public.decks (
  id            text not null,
  user_id       uuid not null references auth.users (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 42),
  icon          text not null default '🌱' check (char_length(icon) <= 8),
  colour        text not null default '#1d5fa8' check (colour ~ '^#[0-9a-fA-F]{6}$'),
  soft          text not null default '#eaf4ff' check (soft ~ '^#[0-9a-fA-F]{6}$'),
  blurb         text not null default '' check (char_length(blurb) <= 160),
  questions     jsonb not null default '[]'::jsonb
                check (jsonb_typeof(questions) = 'array'
                       and jsonb_array_length(questions) between 1 and 60
                       and pg_column_size(questions) <= 262144),
  content_hash  text not null default '',
  question_hash text not null default '',
  source_hash   text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists decks_user_updated_idx
  on public.decks (user_id, updated_at desc);
create index if not exists decks_user_content_hash_idx
  on public.decks (user_id, content_hash);
create index if not exists decks_user_source_hash_idx
  on public.decks (user_id, source_hash);

-- ---------- progress (XP / streaks / mastery / settings) ----------
create table if not exists public.progress (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  xp          integer not null default 0 check (xp between 0 and 10000000),
  best_streak integer not null default 0 check (best_streak between 0 and 100000),
  mastery     jsonb not null default '{}'::jsonb
              check (jsonb_typeof(mastery) = 'object' and pg_column_size(mastery) <= 16384),
  deck_id     text not null default 'logic',
  mode_id     text not null default 'run',
  sound       boolean not null default true,
  motion      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- updated_at auto-touch ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists decks_touch_updated_at on public.decks;
create trigger decks_touch_updated_at
  before update on public.decks
  for each row execute function public.touch_updated_at();

drop trigger if exists progress_touch_updated_at on public.progress;
create trigger progress_touch_updated_at
  before update on public.progress
  for each row execute function public.touch_updated_at();

-- ---------- Row Level Security: own rows only ----------
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.decks    force row level security;
alter table public.progress force row level security;
alter table public.decks    enable row level security;
alter table public.progress enable row level security;

-- profiles
drop policy if exists "profiles: read own"   on public.profiles;
drop policy if exists "profiles: insert own" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
drop policy if exists "profiles: delete own" on public.profiles;
create policy "profiles: read own"   on public.profiles
  for select to authenticated using (auth.uid() = user_id);
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check (auth.uid() = user_id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "profiles: delete own" on public.profiles
  for delete to authenticated using (auth.uid() = user_id);

-- decks
drop policy if exists "decks: read own"   on public.decks;
drop policy if exists "decks: insert own" on public.decks;
drop policy if exists "decks: update own" on public.decks;
drop policy if exists "decks: delete own" on public.decks;
create policy "decks: read own"   on public.decks
  for select to authenticated using (auth.uid() = user_id);
create policy "decks: insert own" on public.decks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "decks: update own" on public.decks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "decks: delete own" on public.decks
  for delete to authenticated using (auth.uid() = user_id);

-- progress
drop policy if exists "progress: read own"   on public.progress;
drop policy if exists "progress: insert own" on public.progress;
drop policy if exists "progress: update own" on public.progress;
drop policy if exists "progress: delete own" on public.progress;
create policy "progress: read own"   on public.progress
  for select to authenticated using (auth.uid() = user_id);
create policy "progress: insert own" on public.progress
  for insert to authenticated with check (auth.uid() = user_id);
create policy "progress: update own" on public.progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "progress: delete own" on public.progress
  for delete to authenticated using (auth.uid() = user_id);
