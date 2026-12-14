-- Marks multiplayer schema. Run in the Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.marks_profiles(id uuid primary key references auth.users(id) on delete cascade,username text unique,xp integer not null default 0 check(xp>=0),created_at timestamptz not null default now());
create table if not exists public.marks_matches(id uuid primary key default gen_random_uuid(),white_id uuid not null references auth.users(id),black_id uuid references auth.users(id),state jsonb not null,status text not null default 'waiting' check(status in('waiting','active','finished')),winner_id uuid references auth.users(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index if not exists marks_waiting_matches on public.marks_matches(status,created_at) where status='waiting';
alter table public.marks_profiles enable row level security;
alter table public.marks_matches enable row level security;
create policy "Profiles readable" on public.marks_profiles for select using(true);
create policy "Users update own profile" on public.marks_profiles for update using(auth.uid()=id) with check(auth.uid()=id);
create policy "Players read own matches" on public.marks_matches for select using(auth.uid()=white_id or auth.uid()=black_id);
grant select,update on public.marks_profiles to authenticated;
grant select on public.marks_matches to authenticated;
alter publication supabase_realtime add table public.marks_matches;
create or replace function public.create_marks_profile() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.marks_profiles(id,username) values(new.id,split_part(new.email,'@',1)) on conflict(id) do nothing; return new; end; $$;
drop trigger if exists marks_user_created on auth.users;
create trigger marks_user_created after insert on auth.users for each row execute procedure public.create_marks_profile();
create or replace function public.find_or_create_marks_match() returns table(match_id uuid,player_color text) language plpgsql security definer set search_path=public as $$
declare found_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select id into found_id from public.marks_matches where status='waiting' and white_id<>auth.uid() order by created_at for update skip locked limit 1;
 if found_id is not null then update public.marks_matches set black_id=auth.uid(),status='active',updated_at=now() where id=found_id; return query select found_id,'dark'::text;
 else insert into public.marks_matches(white_id,state,status) values(auth.uid(),jsonb_build_object('board','[]'::jsonb,'turn','light','moves','[]'::jsonb),'waiting') returning id into found_id; return query select found_id,'light'::text; end if;
end; $$;
create or replace function public.submit_marks_move(p_match_id uuid,p_next_state jsonb,p_finished boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare m public.marks_matches;
begin
 select * into m from public.marks_matches where id=p_match_id for update;
 if not found then raise exception 'Match not found'; end if;
 if auth.uid() not in(m.white_id,m.black_id) then raise exception 'Not a player in this match'; end if;
 if m.status<>'active' then raise exception 'Match is not active'; end if;
 if (m.state->>'turn') is distinct from case when auth.uid()=m.white_id then 'light' else 'dark' end then raise exception 'It is not your turn'; end if;
 if jsonb_typeof(p_next_state->'board')<>'array' or jsonb_array_length(p_next_state->'board')<>7 then raise exception 'Invalid board state'; end if;
 update public.marks_matches set state=p_next_state,status=case when p_finished then 'finished' else 'active' end,updated_at=now() where id=p_match_id;
end; $$;
grant execute on function public.find_or_create_marks_match() to authenticated;
grant execute on function public.submit_marks_move(uuid,jsonb,boolean) to authenticated;