-- Serialize matchmaking requests to prevent simultaneous queue creation races.
create or replace function public.find_or_create_marks_match()
returns table(match_id uuid, player_color text)
language plpgsql security definer set search_path = ''
as $function$
declare found_id uuid; waiting_player uuid; joining_player_is_red boolean;
begin
 if not public.marks_client_version_allowed() then
  raise exception 'Online multiplayer requires Marks 1.0.7 or newer.';
 end if;
 perform public.marks_assert_not_banned();
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('marks-global-matchmaking-queue',0));
 select m.id,m.white_id into found_id,waiting_player
 from public.marks_matches m join auth.users u on u.id=m.white_id
 where m.status='waiting' and m.white_id<>auth.uid() and m.black_id is null
 and (u.banned_until is null or u.banned_until<=pg_catalog.now()) and u.deleted_at is null
 order by m.created_at limit 1 for update of m skip locked;
 if found_id is not null then
  joining_player_is_red:=pg_catalog.random()<0.5;
  if joining_player_is_red then
   update public.marks_matches set white_id=auth.uid(),black_id=waiting_player,status='active',
    state=jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),
    updated_at=pg_catalog.now() where id=found_id;
   return query select found_id,'red'::text;
  else
   update public.marks_matches set black_id=auth.uid(),status='active',
    state=jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),
    updated_at=pg_catalog.now() where id=found_id;
   return query select found_id,'blue'::text;
  end if;
  return;
 end if;
 select m.id into found_id from public.marks_matches m
 where m.status='waiting' and m.white_id=auth.uid() and m.black_id is null
 order by m.created_at desc limit 1 for update;
 if found_id is not null then return query select found_id,'red'::text; return; end if;
 insert into public.marks_matches(white_id,state,status)
 values(auth.uid(),jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),'waiting')
 returning id into found_id;
 return query select found_id,'red'::text;
end;
$function$;
revoke all on function public.find_or_create_marks_match() from public,anon;
grant execute on function public.find_or_create_marks_match() to authenticated;
notify pgrst,'reload schema';