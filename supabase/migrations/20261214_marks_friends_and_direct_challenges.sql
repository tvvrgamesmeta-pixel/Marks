-- Friends and direct friend challenges for Marks 1.0.5+
create table if not exists public.marks_friends (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint marks_friends_no_self check (requester_id <> addressee_id),
  constraint marks_friends_unique_pair unique (requester_id, addressee_id)
);
create index if not exists marks_friends_addressee_status_idx on public.marks_friends(addressee_id,status);
create index if not exists marks_friends_requester_status_idx on public.marks_friends(requester_id,status);
alter table public.marks_friends enable row level security;
drop policy if exists marks_friends_read_participant on public.marks_friends;
create policy marks_friends_read_participant on public.marks_friends for select to authenticated
using (auth.uid() = requester_id or auth.uid() = addressee_id);
revoke all on public.marks_friends from anon, authenticated;
grant select on public.marks_friends to authenticated;

create or replace function public.marks_set_username(p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare clean_name text;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  clean_name := pg_catalog.btrim(p_username);
  if clean_name is null or pg_catalog.length(clean_name) < 3 or pg_catalog.length(clean_name) > 20
     or clean_name !~ '^[A-Za-z0-9_]+$' then
    raise exception 'Username must be 3–20 characters using letters, numbers, or underscores.';
  end if;
  insert into public.marks_profiles(id, username) values(auth.uid(), clean_name)
  on conflict (id) do update set username = excluded.username;
  return clean_name;
exception when unique_violation then raise exception 'That username is already taken.';
end;
$$;

create or replace function public.marks_send_friend_request(p_username text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare target_id uuid; target_name text; existing_status text;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select id, username into target_id, target_name from public.marks_profiles
  where pg_catalog.lower(username) = pg_catalog.lower(pg_catalog.btrim(p_username)) and id <> auth.uid();
  if target_id is null then raise exception 'No player found with that username.'; end if;
  select status into existing_status from public.marks_friends
  where (requester_id=auth.uid() and addressee_id=target_id) or (requester_id=target_id and addressee_id=auth.uid())
  limit 1;
  if existing_status='accepted' then raise exception 'You are already friends.'; end if;
  if exists(select 1 from public.marks_friends where requester_id=target_id and addressee_id=auth.uid() and status='pending') then
    update public.marks_friends set status='accepted', accepted_at=pg_catalog.now()
    where requester_id=target_id and addressee_id=auth.uid();
    return jsonb_build_object('status','accepted','username',target_name);
  end if;
  insert into public.marks_friends(requester_id,addressee_id,status) values(auth.uid(),target_id,'pending')
  on conflict(requester_id,addressee_id) do nothing;
  return jsonb_build_object('status','pending','username',target_name);
end;
$$;

create or replace function public.marks_accept_friend_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  update public.marks_friends set status='accepted', accepted_at=pg_catalog.now()
  where id=p_request_id and addressee_id=auth.uid() and status='pending';
  if not found then raise exception 'Friend request not found.'; end if;
end;
$$;

create or replace function public.marks_list_friends()
returns table(request_id uuid, player_id uuid, username text, relationship text, created_at timestamptz)
language sql security definer set search_path = '' as $$
  select f.id,
    case when f.requester_id=auth.uid() then f.addressee_id else f.requester_id end,
    p.username,
    case when f.status='accepted' then 'friend' when f.addressee_id=auth.uid() then 'incoming' else 'outgoing' end,
    f.created_at
  from public.marks_friends f
  join public.marks_profiles p on p.id=case when f.requester_id=auth.uid() then f.addressee_id else f.requester_id end
  where auth.uid() is not null and (f.requester_id=auth.uid() or f.addressee_id=auth.uid())
  order by f.created_at desc;
$$;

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
  insert into public.marks_matches(white_id,black_id,state,status)
  values(auth.uid(),p_friend_id,jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),'active')
  returning id into new_match_id;
  return query select new_match_id,'red'::text;
end;
$$;

revoke all on function public.marks_set_username(text) from public;
revoke all on function public.marks_send_friend_request(text) from public;
revoke all on function public.marks_accept_friend_request(uuid) from public;
revoke all on function public.marks_list_friends() from public;
revoke all on function public.marks_challenge_friend(uuid) from public;
grant execute on function public.marks_set_username(text) to authenticated;
grant execute on function public.marks_send_friend_request(text) to authenticated;
grant execute on function public.marks_accept_friend_request(uuid) to authenticated;
grant execute on function public.marks_list_friends() to authenticated;
grant execute on function public.marks_challenge_friend(uuid) to authenticated;
