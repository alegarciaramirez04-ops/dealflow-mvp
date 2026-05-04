-- DealFlow MVP saved deals table
-- Run this in the Supabase SQL editor after creating your project.

create extension if not exists "pgcrypto";

create table if not exists public.saved_deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  address text,
  deal_data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists saved_deals_user_id_created_at_idx
  on public.saved_deals (user_id, created_at desc);

alter table public.saved_deals enable row level security;

drop policy if exists "Users can read their own saved deals" on public.saved_deals;
create policy "Users can read their own saved deals"
  on public.saved_deals
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own saved deals" on public.saved_deals;
create policy "Users can create their own saved deals"
  on public.saved_deals
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own saved deals" on public.saved_deals;
create policy "Users can delete their own saved deals"
  on public.saved_deals
  for delete
  using (auth.uid() = user_id);
