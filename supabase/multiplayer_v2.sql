-- Marks multiplayer v2: ten pieces per player, red versus blue.
-- Run after supabase/schema.sql.
create or replace function public.marks_initial_board() returns jsonb
language plpgsql immutable set search_path=public as $body$
declare b jsonb := '[]'::jsonb; row_json jsonb; r integer; c integer; t text[] := array['spark','weaver','strider','crown','strider','weaver','spark'];
begin
 for r in 0..6 loop
  row_json := '[]'::jsonb;
  for c in 0..6 loop
   if r=0 or (r=1 and c between 2 and 4) then
    row_json := row_json || jsonb_build_array(jsonb_build_object('type',case when r=0 then t[c+1] else case c when 2 then 'strider' when 3 then 'weaver' else 'spark' end end,'color','blue'));
   elsif r=6 or (r=5 and c between 2 and 4) then
    row_json := row_json || jsonb_build_array(jsonb_build_object('type',case when r=6 then t[c+1] else case c when 2 then 'strider' when 3 then 'weaver' else 'spark' end end,'color','red'));
   else row_json := row_json || jsonb_build_array('null'::jsonb);
   end if;
  end loop;
  b := b || jsonb_build_array(row_json);
 end loop;
 return b;
end;
$body$;

create or replace function public.find_or_create_marks_match()
returns table(match_id uuid, player_color text)
language plpgsql security definer set search_path=public as $body$
declare found_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select m.id into found_id from public.marks_matches m
 where m.status='waiting' and m.white_id<>auth.uid() and m.black_id is null
 order by m.created_at for update skip locked limit 1;
 if found_id is not null then
  update public.marks_matches set black_id=auth.uid(),status='active',
   state=jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),updated_at=now()
  where id=found_id;
  return query select found_id,'blue'::text;
 else
  insert into public.marks_matches(white_id,state,status)
  values(auth.uid(),jsonb_build_object('board',public.marks_initial_board(),'turn','red','moves','[]'::jsonb),'waiting')
  returning id into found_id;
  return query select found_id,'red'::text;
 end if;
end;
$body$;

drop function if exists public.submit_marks_move(uuid,jsonb,boolean);

create or replace function public.submit_marks_move(
 p_match_id uuid,p_from_row integer,p_from_col integer,p_to_row integer,p_to_col integer
) returns jsonb language plpgsql security definer set search_path=public as $body$
declare
 m public.marks_matches; b jsonb; fp jsonb; tp jsonb; typ text; clr text;
 dx integer; dy integer; valid_move boolean := false; captured text; next_turn text;
 winner uuid := null; central integer := 0; rr integer; cc integer; step integer; middle jsonb; row_json jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if least(p_from_row,p_from_col,p_to_row,p_to_col)<0 or greatest(p_from_row,p_from_col,p_to_row,p_to_col)>6 then raise exception 'Square is outside the board'; end if;
 select * into m from public.marks_matches where id=p_match_id for update;
 if not found then raise exception 'Match not found'; end if;
 if m.status<>'active' then raise exception 'Match is not active'; end if;
 if auth.uid() is distinct from m.white_id and auth.uid() is distinct from m.black_id then raise exception 'You are not in this match'; end if;
 if (m.state->>'turn') is distinct from (case when auth.uid()=m.white_id then 'red' else 'blue' end) then raise exception 'It is not your turn'; end if;
 b:=m.state->'board'; if jsonb_array_length(b)<>7 then raise exception 'Invalid board'; end if;
 fp:=b->p_from_row->p_from_col; tp:=b->p_to_row->p_to_col;
 if fp='null'::jsonb then raise exception 'No mark on that square'; end if;
 typ:=fp->>'type'; clr:=fp->>'color';
 if clr<>(case when auth.uid()=m.white_id then 'red' else 'blue' end) then raise exception 'That mark belongs to your opponent'; end if;
 if tp<>'null'::jsonb and tp->>'color'=clr then raise exception 'Cannot capture your own mark'; end if;
 dx:=abs(p_to_row-p_from_row); dy:=abs(p_to_col-p_from_col);
 if typ='crown' then valid_move:=greatest(dx,dy)=1;
 elsif typ='strider' and ((dx=0 and dy between 1 and 2) or (dy=0 and dx between 1 and 2)) then
  valid_move:=true;
  if dx+dy=2 then
   if dx=0 then step:=sign(p_to_col-p_from_col); middle:=b->p_from_row->(p_from_col+step);
   else step:=sign(p_to_row-p_from_row); middle:=b->(p_from_row+step)->p_from_col; end if;
   if middle<>'null'::jsonb then valid_move:=false; end if;
  end if;
 elsif typ='weaver' then valid_move:=dx=2 and dy=2;
 elsif typ='spark' then valid_move:=(dx=1 and dy=2) or (dx=2 and dy=1);
 end if;
 if not valid_move then raise exception 'Illegal move for this mark'; end if;
 captured:=case when tp='null'::jsonb then null else tp->>'type' end;
 row_json:=b->p_from_row; row_json:=jsonb_set(row_json,array[p_from_col::text],'null'::jsonb,false);
 b:=jsonb_set(b,array[p_from_row::text],row_json,false);
 row_json:=b->p_to_row; row_json:=jsonb_set(row_json,array[p_to_col::text],fp,false);
 b:=jsonb_set(b,array[p_to_row::text],row_json,false);
 next_turn:=case when clr='red' then 'blue' else 'red' end;
 if captured='crown' then winner:=auth.uid();
 else
  for rr in 2..4 loop for cc in 2..4 loop
   if b->rr->cc<>'null'::jsonb and b->rr->cc->>'color'=clr then central:=central+1; end if;
  end loop; end loop;
  if central>=4 then winner:=auth.uid(); end if;
 end if;
 update public.marks_matches
 set state=jsonb_build_object('board',b,'turn',next_turn,'moves',coalesce(m.state->'moves','[]'::jsonb)||jsonb_build_array(typ||' '||chr(65+p_from_col)||(7-p_from_row)::text||' → '||chr(65+p_to_col)||(7-p_to_row)::text)),
 status=case when winner is not null then 'finished' else 'active' end,winner_id=winner,updated_at=now()
 where id=p_match_id returning * into m;
 return jsonb_build_object('board',m.state->'board','turn',m.state->>'turn','moves',m.state->'moves','status',m.status,'winner',m.winner_id);
end;
$body$;

revoke all on function public.find_or_create_marks_match() from public, anon;
revoke all on function public.submit_marks_move(uuid,integer,integer,integer,integer) from public, anon;
grant execute on function public.marks_initial_board() to authenticated;
grant execute on function public.find_or_create_marks_match() to authenticated;
grant execute on function public.submit_marks_move(uuid,integer,integer,integer,integer) to authenticated;
