-- Marks multiplayer v5: seven ways to win.
-- New: Bulwark Break, Corner Control, Bulwark Breakthrough,
-- Material Supremacy, and Crown's Circle.
-- Existing: Crown Capture and Center Control.
CREATE OR REPLACE FUNCTION public.submit_marks_move(p_match_id uuid, p_from_row integer, p_from_col integer, p_to_row integer, p_to_col integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 m public.marks_matches; b jsonb; fp jsonb; tp jsonb; typ text; clr text; enemy text;
 dx integer; dy integer; valid_move boolean:=false; captured text; next_turn text;
 winner uuid:=null; central integer:=0; rr integer; cc integer; step integer;
 middle jsonb; row_json jsonb; board_size integer; center_start integer;
 center_target integer; enemy_guardians integer; enemy_bulwarks integer;
 enemy_pieces integer; corners integer:=0; edge_row integer; breakthrough boolean:=false;
 crown_row integer:=-1; crown_col integer:=-1; circle_count integer:=0;
 adj_rows integer[]; adj_cols integer[]; i integer; win_reason text:=null;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if least(p_from_row,p_from_col,p_to_row,p_to_col)<0 then raise exception 'Square is outside the board'; end if;
 select * into m from public.marks_matches where id=p_match_id for update;
 if not found then raise exception 'Match not found'; end if;
 if m.status<>'active' then raise exception 'Match is not active'; end if;
 if auth.uid() is distinct from m.white_id and auth.uid() is distinct from m.black_id then raise exception 'You are not in this match'; end if;
 if (m.state->>'turn') is distinct from (case when auth.uid()=m.white_id then 'red' else 'blue' end) then raise exception 'It is not your turn'; end if;
 b:=m.state->'board'; board_size:=jsonb_array_length(b);
 if board_size not in (7,9) or greatest(p_from_row,p_from_col,p_to_row,p_to_col)>=board_size then raise exception 'Square is outside the board'; end if;
 fp:=b->p_from_row->p_from_col; tp:=b->p_to_row->p_to_col;
 if fp='null'::jsonb then raise exception 'No mark on that square'; end if;
 typ:=fp->>'type'; clr:=fp->>'color'; enemy:=case when clr='red' then 'blue' else 'red' end;
 if clr<>(case when auth.uid()=m.white_id then 'red' else 'blue' end) then raise exception 'That mark belongs to your opponent'; end if;
 if tp<>'null'::jsonb and tp->>'color'=clr then raise exception 'Cannot capture your own mark'; end if;

 if tp<>'null'::jsonb and tp->>'type'<>'bulwark' then
  select count(*) into enemy_bulwarks
  from jsonb_array_elements(b) as br(row_value)
  cross join lateral jsonb_array_elements(br.row_value) as sq(cell_value)
  where sq.cell_value->>'color'=tp->>'color' and sq.cell_value->>'type'='bulwark';
  if enemy_bulwarks>0 then raise exception 'The Bulwark line shields that side. Remove all Bulwarks first'; end if;
 end if;
 if tp<>'null'::jsonb and tp->>'type'='crown' then
  select count(*) into enemy_guardians
  from jsonb_array_elements(b) as br(row_value)
  cross join lateral jsonb_array_elements(br.row_value) as sq(cell_value)
  where sq.cell_value->>'color'=tp->>'color' and sq.cell_value->>'type'='guardian';
  if enemy_guardians>0 then raise exception 'The Crown is protected while a Guardian remains'; end if;
 end if;
 dx:=abs(p_to_row-p_from_row); dy:=abs(p_to_col-p_from_col);
 if typ='crown' or typ='guardian' then valid_move:=greatest(dx,dy)=1;
 elsif typ='strider' and ((dx=0 and dy between 1 and 2) or (dy=0 and dx between 1 and 2)) then
  valid_move:=true;
  if dx+dy=2 then
   if dx=0 then step:=sign(p_to_col-p_from_col); middle:=b->p_from_row->(p_from_col+step);
   else step:=sign(p_to_row-p_from_row); middle:=b->(p_from_row+step)->p_from_col; end if;
   if middle<>'null'::jsonb then valid_move:=false; end if;
  end if;
 elsif typ='weaver' then valid_move:=dx=2 and dy=2;
 elsif typ='spark' then valid_move:=(dx=1 and dy=2) or (dx=2 and dy=1);
 elsif typ='bulwark' then
  step:=case when clr='red' then -1 else 1 end;
  rr:=case when clr='red' then 6 else 2 end;
  if dy=0 and p_to_row-p_from_row=step and tp='null'::jsonb then valid_move:=true;
  elsif dy=0 and p_from_row=rr and p_to_row-p_from_row=2*step and tp='null'::jsonb then
   middle:=b->(p_from_row+step)->p_from_col; valid_move:=middle='null'::jsonb;
  elsif dy=1 and p_to_row-p_from_row=step and tp<>'null'::jsonb and tp->>'color'<>clr then valid_move:=true;
  end if;
 end if;
 if not valid_move then raise exception 'Illegal move for this mark'; end if;

 captured:=case when tp='null'::jsonb then null else tp->>'type' end;
 row_json:=b->p_from_row; row_json:=jsonb_set(row_json,array[p_from_col::text],'null'::jsonb,false);
 b:=jsonb_set(b,array[p_from_row::text],row_json,false);
 row_json:=b->p_to_row; row_json:=jsonb_set(row_json,array[p_to_col::text],fp,false);
 b:=jsonb_set(b,array[p_to_row::text],row_json,false);
 next_turn:=case when clr='red' then 'blue' else 'red' end;

 if captured='crown' then
  winner:=auth.uid(); win_reason:='Crown Capture';
 else
  select count(*) into enemy_bulwarks from jsonb_array_elements(b) as br(row_value)
  cross join lateral jsonb_array_elements(br.row_value) as sq(cell_value)
  where sq.cell_value->>'color'=enemy and sq.cell_value->>'type'='bulwark';
  select count(*) into enemy_pieces from jsonb_array_elements(b) as br(row_value)
  cross join lateral jsonb_array_elements(br.row_value) as sq(cell_value)
  where sq.cell_value->>'color'=enemy;

  if enemy_bulwarks=0 then win_reason:='Bulwark Break';
  else
   if b->0->0->>'color'=clr then corners:=corners+1; end if;
   if b->0->(board_size-1)->>'color'=clr then corners:=corners+1; end if;
   if b->(board_size-1)->0->>'color'=clr then corners:=corners+1; end if;
   if b->(board_size-1)->(board_size-1)->>'color'=clr then corners:=corners+1; end if;
   if corners=4 then win_reason:='Corner Control'; end if;

   edge_row:=case when clr='red' then 0 else board_size-1 end;
   for cc in 0..board_size-1 loop
    if b->edge_row->cc<>'null'::jsonb and b->edge_row->cc->>'color'=clr and b->edge_row->cc->>'type'='bulwark' then breakthrough:=true; end if;
   end loop;
   if win_reason is null and breakthrough then win_reason:='Breakthrough'; end if;
   if win_reason is null and enemy_pieces<=10 then win_reason:='Material Supremacy'; end if;

   for rr in 0..board_size-1 loop for cc in 0..board_size-1 loop
    if b->rr->cc<>'null'::jsonb and b->rr->cc->>'color'=enemy and b->rr->cc->>'type'='crown' then
     crown_row:=rr; crown_col:=cc;
    end if;
   end loop; end loop;
   if win_reason is null and crown_row>=0 then
    adj_rows:=array[crown_row-1,crown_row+1,crown_row,crown_row];
    adj_cols:=array[crown_col,crown_col,crown_col-1,crown_col+1];
    for i in 1..4 loop
     if adj_rows[i]>=0 and adj_rows[i]<board_size and adj_cols[i]>=0 and adj_cols[i]<board_size
       and b->adj_rows[i]->adj_cols[i]<>'null'::jsonb
       and b->adj_rows[i]->adj_cols[i]->>'color'=clr then circle_count:=circle_count+1; end if;
    end loop;
    if circle_count=3 then win_reason:='Crown''s Circle'; end if;
   end if;
   center_start:=case when board_size=7 then 2 else 3 end;
   center_target:=case when board_size=7 then 4 else 5 end;
   for rr in center_start..center_start+2 loop for cc in center_start..center_start+2 loop
    if b->rr->cc<>'null'::jsonb and b->rr->cc->>'color'=clr then central:=central+1; end if;
   end loop; end loop;
   if win_reason is null and central>=center_target then win_reason:='Center Control'; end if;
  end if;
  if win_reason is not null then winner:=auth.uid(); end if;
 end if;

 update public.marks_matches
 set state=jsonb_build_object('board',b,'turn',next_turn,'moves',
   coalesce(m.state->'moves','[]'::jsonb)||jsonb_build_array(
    typ||' '||chr(65+p_from_col)||(board_size-p_from_row)::text||' → '||
    chr(65+p_to_col)||(board_size-p_to_row)::text),'win_reason',win_reason),
 status=case when winner is not null then 'finished' else 'active' end,
 winner_id=winner,updated_at=pg_catalog.now()
 where id=p_match_id returning * into m;
 return jsonb_build_object('board',m.state->'board','turn',m.state->>'turn','moves',m.state->'moves',
   'status',m.status,'winner',m.winner_id,'win_reason',m.state->>'win_reason');
end;
$function$

revoke all on function public.submit_marks_move(uuid,integer,integer,integer,integer) from public, anon;
grant execute on function public.submit_marks_move(uuid,integer,integer,integer,integer) to authenticated;
