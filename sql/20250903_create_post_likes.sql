-- Up Migration: Create post_likes table with RLS and policies
begin;

create table if not exists post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  user_id uuid not null default auth.uid(), -- RLS: default to current user
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

alter table post_likes enable row level security;

-- Policy: Anyone can SELECT (needed for .select() after insert/delete)
create policy "Allow select" on post_likes
  for select using (true);

-- Policy: Only authenticated users can INSERT their own like
create policy "Allow insert" on post_likes
  for insert with check (auth.uid() is not null and user_id = auth.uid());

-- Policy: Only owner can DELETE their own like
create policy "Allow delete" on post_likes
  for delete using (user_id = auth.uid());

-- (Optional) Policy: Only owner can UPDATE their own like
create policy "Allow update" on post_likes
  for update using (user_id = auth.uid());

commit;

-- Down Migration: Drop policies and table
begin;

drop policy if exists "Allow select" on post_likes;
drop policy if exists "Allow insert" on post_likes;
drop policy if exists "Allow delete" on post_likes;
drop policy if exists "Allow update" on post_likes;
drop table if exists post_likes;

commit;
