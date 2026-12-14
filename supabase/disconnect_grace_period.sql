-- Marks disconnect grace period: players can return within 10 seconds.
alter table public.marks_matches
  add column if not exists disconnect_deadline timestamptz;

alter table public.marks_matches
  add column if not exists disconnect_user_id uuid references auth.users(id) on delete set null;

create or replace function public.process_marks_disconnect(p_match_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.marks_matches;
  winner uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_action not in ('disconnect', 'resume', 'check', 'forfeit') then
    raise exception 'Invalid disconnect action';
  end if;

  select * into m from public.marks_matches
  where id=p_match_id and (white_id=auth.uid() or black_id=auth.uid())
  for update;
  if not found then raise exception 'Match not found or you are not a participant'; end if;

  if m.status='active' then
    if p_action='disconnect' then
      update public.marks_matches
      set disconnect_deadline=pg_catalog.now()+interval '10 seconds',
          disconnect_user_id=auth.uid(),updated_at=pg_catalog.now()
      where id=p_match_id returning * into m;
    elsif p_action='forfeit' then
      winner:=case when m.white_id=auth.uid() then m.black_id else m.white_id end;
      update public.marks_matches
      set status='finished',winner_id=winner,disconnect_deadline=null,disconnect_user_id=null,
          state=jsonb_set(coalesce(state,'{}'::jsonb),'{win_reason}','"Disconnect"'::jsonb,true),
          updated_at=pg_catalog.now()
      where id=p_match_id returning * into m;
    elsif p_action='resume' and m.disconnect_user_id=auth.uid()
      and m.disconnect_deadline is not null then
      if m.disconnect_deadline<=pg_catalog.now() then
        winner:=case when m.disconnect_user_id=m.white_id then m.black_id else m.white_id end;
        update public.marks_matches
        set status='finished',winner_id=winner,disconnect_deadline=null,disconnect_user_id=null,
            state=jsonb_set(coalesce(state,'{}'::jsonb),'{win_reason}','"Disconnect"'::jsonb,true),
            updated_at=pg_catalog.now()
        where id=p_match_id returning * into m;
      else
        update public.marks_matches
        set disconnect_deadline=null,disconnect_user_id=null,updated_at=pg_catalog.now()
        where id=p_match_id returning * into m;
      end if;
    elsif p_action='check' and m.disconnect_deadline is not null
      and m.disconnect_deadline<=pg_catalog.now() then
      winner:=case when m.disconnect_user_id=m.white_id then m.black_id else m.white_id end;
      update public.marks_matches
      set status='finished',winner_id=winner,disconnect_deadline=null,disconnect_user_id=null,
          state=jsonb_set(coalesce(state,'{}'::jsonb),'{win_reason}','"Disconnect"'::jsonb,true),
          updated_at=pg_catalog.now()
      where id=p_match_id returning * into m;
    end if;
  end if;

  return jsonb_build_object('id',m.id,'status',m.status,'winner_id',m.winner_id,
    'state',m.state,'disconnect_deadline',m.disconnect_deadline);
end;
$$;

revoke all on function public.process_marks_disconnect(uuid,text) from public,anon;
grant execute on function public.process_marks_disconnect(uuid,text) to authenticated;
