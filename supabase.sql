-- Run this entire script in Supabase Dashboard > SQL Editor > New query.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 160),
  due_date date,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) <= 120),
  created_at timestamptz not null default now()
);
alter table public.tasks enable row level security;
alter table public.projects enable row level security;
drop policy if exists "Users can manage own tasks" on public.tasks;
create policy "Users can manage own tasks" on public.tasks for all to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can manage own projects" on public.projects;
create policy "Users can manage own projects" on public.projects for all to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);
