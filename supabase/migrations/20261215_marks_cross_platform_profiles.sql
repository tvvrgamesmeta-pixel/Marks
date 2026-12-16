create or replace function public.marks_get_my_profile()
returns table(username text, xp integer)
language sql
security definer
set search_path = ''
as $$
  select p.username, coalesce(p.xp, 0)
  from public.marks_profiles p
  where p.id = auth.uid()
    and auth.uid() is not null;
$$;

create or replace function public.marks_save_my_profile(p_username text, p_xp integer)
returns table(username text, xp integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
  saved_xp integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in required';
  end if;

  clean_name := pg_catalog.btrim(p_username);
  if clean_name is null or pg_catalog.length(clean_name) < 3
     or pg_catalog.length(clean_name) > 20
     or clean_name !~ '^[A-Za-z0-9_]+$' then
    raise exception 'Username must be 3–20 characters using letters, numbers, or underscores.';
  end if;

  saved_xp := greatest(0, least(coalesce(p_xp, 0), 2147483647));

  insert into public.marks_profiles(id, username, xp)
  values (auth.uid(), clean_name, saved_xp)
  on conflict (id) do update
    set username = excluded.username,
        xp = greatest(public.marks_profiles.xp, excluded.xp);

  return query
    select p.username, p.xp
    from public.marks_profiles p
    where p.id = auth.uid();
exception
  when unique_violation then
    raise exception 'That username is already taken.';
end;
$$;

revoke all on function public.marks_get_my_profile() from public;
revoke all on function public.marks_save_my_profile(text, integer) from public;
grant execute on function public.marks_get_my_profile() to authenticated;
grant execute on function public.marks_save_my_profile(text, integer) to authenticated;
