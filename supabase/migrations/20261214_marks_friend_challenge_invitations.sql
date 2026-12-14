-- Friend challenges are invitations: the challenged player accepts to join.
create table if not exists public.marks_friend_challenges (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.marks_matches(id) on delete cascade,
  challenger_id uuid not null references auth.users(id) on delete cascade,
  challenged_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','expired')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint marks_friend_challenges_no_self check (challenger_id <> challenged_id)
);
create index if not exists marks_friend_challenges_incoming_idx on public.marks_friend_challenges(challenged_id,status,created_at desc);
alter table public.marks_friend_challenges enable row level security;
revoke all on public.marks_friend_challenges from anon, authenticated;

create or replace function public.marks_challenge_friend(p_friend_id uuid)
returns table(match_id uuid, player_color text)
language plpgsql security definer set search_path = '' as $$
declare new_match_id uuid;
begin
 if not public.marks_client_version_allowed() then raise exception 'Online multiplayer requires Marks 1.0.5 or newer.'; end if;
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if not exists(select 1 from public.marks_friends f where f.status='accepted'
   and ((f.requester_id=auth.uid() and f.addressee_id=p_friend_id) or (f.requester_id=p_friend_id and f.addressee_id=auth.uid()))) then
  raise exception 'Add this player as a friend before challenging them.';
 end if;
 insert into public.marks_matches(white_id,state,status)
 values(auth.uid(),jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),'waiting')
 returning id into new_match_id;
 insert into public.marks_friend_challenges(match_id,challenger_id,challenged_id)
 values(new_match_id,auth.uid(),p_friend_id);
 return query select new_match_id,'red'::text;
end;
$$;

create or replace function public.marks_list_friend_challenges()
returns table(challenge_id uuid, match_id uuid, challenger_id uuid, challenger_username text, created_at timestamptz)
language sql security definer set search_path = '' as $$
 select c.id,c.match_id,c.challenger_id,p.username,c.created_at
 from public.marks_friend_challenges c
 join public.marks_profiles p on p.id=c.challenger_id
 where auth.uid()=c.challenged_id and c.status='pending'
 order by c.created_at desc;
$$;

create or replace function public.marks_accept_friend_challenge(p_challenge_id uuid)
returns table(match_id uuid, player_color text)
language plpgsql security definer set search_path = '' as $$
declare target_match uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select c.match_id into target_match from public.marks_friend_challenges c
 where c.id=p_challenge_id and c.challenged_id=auth.uid() and c.status='pending' for update;
 if target_match is null then raise exception 'This challenge is no longer available.'; end if;
 update public.marks_matches set black_id=auth.uid(),status='active',updated_at=pg_catalog.now()
 where id=target_match and status='waiting' and black_id is null;
 if not found then raise exception 'This match is no longer waiting.'; end if;
 update public.marks_friend_challenges set status='accepted',responded_at=pg_catalog.now() where id=p_challenge_id;
 return query select target_match,'blue'::text;
end;
$$;
revoke all on function public.marks_list_friend_challenges() from public;
revoke all on function public.marks_accept_friend_challenge(uuid) from public;
grant execute on function public.marks_list_friend_challenges() to authenticated;
grant execute on function public.marks_accept_friend_challenge(uuid) to authenticated;
create unique index if not exists marks_profiles_username_ci_unique
on public.marks_profiles (pg_catalog.lower(username)) where username is not null;
