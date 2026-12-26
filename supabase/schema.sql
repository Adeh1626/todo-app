-- Run this once in the Supabase SQL Editor.

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text text not null check (char_length(trim(text)) > 0),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.lists enable row level security;
alter table public.items enable row level security;

grant select, insert, update, delete on public.lists to authenticated;
grant select, insert, update, delete on public.items to authenticated;

create policy "Users manage their own lists"
  on public.lists
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own items"
  on public.items
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.lists l
      where l.id = list_id and l.user_id = (select auth.uid())
    )
  );
  alter table public.items add column due_date date;