-- Marks remote release gate. The initial state is OFF.
-- Only project administrators should change enabled/minimum_version in Supabase SQL Editor.
create table if not exists public.marks_release_gate (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  minimum_version text not null default '1.0.3',
  message text not null default 'Please update to the lastest version',
  updated_at timestamptz not null default now()
);
insert into public.marks_release_gate (singleton, enabled, minimum_version, message)
values (true, false, '1.0.3', 'Please update to the lastest version')
on conflict (singleton) do nothing;
alter table public.marks_release_gate enable row level security;
revoke all on public.marks_release_gate from public, anon, authenticated;
grant select on public.marks_release_gate to anon, authenticated;
drop policy if exists "Public can read Marks release gate" on public.marks_release_gate;
create policy "Public can read Marks release gate"
on public.marks_release_gate for select to anon, authenticated using (true);
create or replace function public.get_marks_release_gate()
returns table (enabled boolean, minimum_version text, message text)
language sql stable security invoker set search_path = ''
as $$
  select g.enabled, g.minimum_version, g.message
  from public.marks_release_gate as g
  where g.singleton = true limit 1;
$$;
revoke all on function public.get_marks_release_gate() from public;
grant execute on function public.get_marks_release_gate() to anon, authenticated;
