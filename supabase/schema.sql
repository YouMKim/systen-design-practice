create table if not exists public.sysdesign_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.sysdesign_saves enable row level security;
drop policy if exists "own save select" on public.sysdesign_saves;
drop policy if exists "own save insert" on public.sysdesign_saves;
drop policy if exists "own save update" on public.sysdesign_saves;
drop policy if exists "own save delete" on public.sysdesign_saves;
create policy "own save select" on public.sysdesign_saves for select using (auth.uid() = user_id);
create policy "own save insert" on public.sysdesign_saves for insert with check (auth.uid() = user_id);
create policy "own save update" on public.sysdesign_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own save delete" on public.sysdesign_saves for delete using (auth.uid() = user_id);
select 'sysdesign schema ok';
