-- Crown's Escape: detect whether a non-Bulwark enemy mark can capture the Crown.
CREATE OR REPLACE FUNCTION public.marks_square_threatened(
 p_board jsonb, p_target_row integer, p_target_col integer, p_attacker_color text
) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path TO ''
AS $helper$
DECLARE
 board_size integer:=jsonb_array_length(p_board);
 rr integer; cc integer; dx integer; dy integer; step integer;
 piece jsonb; middle jsonb; attacks boolean;
BEGIN
 FOR rr IN 0..board_size-1 LOOP
  FOR cc IN 0..board_size-1 LOOP
   piece:=p_board->rr->cc;
   IF piece='null'::jsonb OR piece->>'color' IS DISTINCT FROM p_attacker_color THEN CONTINUE; END IF;
   dx:=abs(p_target_row-rr); dy:=abs(p_target_col-cc); attacks:=false;
   CASE piece->>'type'
    WHEN 'crown' THEN attacks:=greatest(dx,dy)=1;
    WHEN 'guardian' THEN attacks:=greatest(dx,dy)=1;
    WHEN 'weaver' THEN attacks:=dx=2 AND dy=2;
    WHEN 'spark' THEN attacks:=(dx=1 AND dy=2) OR (dx=2 AND dy=1);
    WHEN 'strider' THEN
     IF ((dx=0 AND dy BETWEEN 1 AND 2) OR (dy=0 AND dx BETWEEN 1 AND 2)) THEN
      attacks:=true;
      IF dx+dy=2 THEN
       IF dx=0 THEN step:=sign(p_target_col-cc); middle:=p_board->rr->(cc+step);
       ELSE step:=sign(p_target_row-rr); middle:=p_board->(rr+step)->cc; END IF;
       IF middle<>'null'::jsonb THEN attacks:=false; END IF;
      END IF;
     END IF;
    ELSE attacks:=false; -- Bulwarks can capture only opposing Bulwarks.
   END CASE;
   IF attacks THEN RETURN true; END IF;
  END LOOP;
 END LOOP;
 RETURN false;
END;
$helper$;
REVOKE ALL ON FUNCTION public.marks_square_threatened(jsonb,integer,integer,text) FROM PUBLIC, anon, authenticated;

-- Marks multiplayer v7: six harder ways to win, with server-enforced Crown's Escape.
-- Bulwark Break now also requires all Guardians removed.
-- Breakthrough requires four Bulwarks on the enemy back rank.
-- Material Supremacy requires three or fewer enemy pieces.
-- Existing: Crown Capture.
DROP FUNCTION IF EXISTS public.submit_marks_move(uuid,integer,integer,integer,integer);
CREATE OR REPLACE FUNCTION public.submit_marks_move(p_match_id uuid, p_from_row integer, p_from_col integer, p_to_row integer, p_to_col integer, p_promotion text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 m public.marks_matches; b jsonb; fp jsonb; tp jsonb; typ text; clr text; enemy text;
 dx integer; dy integer; valid_move boolean:=false; captured text; next_turn text;
 winner uuid:=null; rr integer; cc integer; step integer;
 middle jsonb; row_json jsonb; board_size integer;
 enemy_guardians integer; enemy_bulwarks integer;
 enemy_pieces integer; enemy_guardian_count integer; corners integer:=0; edge_row integer; breakthrough_count integer:=0;
 crown_threatened boolean:=false; crown_escape_move boolean:=false; crown_escape_count integer:=0;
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

 -- If the current player's Crown is threatened and has any legal adjacent square,
 -- the player must move the Crown. The database is authoritative for online matches.
 FOR rr IN 0..board_size-1 LOOP
  FOR cc IN 0..board_size-1 LOOP
   IF b->rr->cc<>'null'::jsonb AND b->rr->cc->>'color'=clr AND b->rr->cc->>'type'='crown' THEN
    crown_row:=rr; crown_col:=cc;
   END IF;
  END LOOP;
 END LOOP;
 IF crown_row>=0 AND public.marks_square_threatened(b,crown_row,crown_col,enemy) THEN
  crown_threatened:=true;
  FOR rr IN crown_row-1..crown_row+1 LOOP
   FOR cc IN crown_col-1..crown_col+1 LOOP
    IF (rr<>crown_row OR cc<>crown_col) AND rr>=0 AND rr<board_size AND cc>=0 AND cc<board_size
       AND (b->rr->cc='null'::jsonb OR b->rr->cc->>'color'<>clr) THEN
     crown_escape_count:=crown_escape_count+1;
    END IF;
   END LOOP;
  END LOOP;
  IF crown_escape_count>0 AND (p_from_row<>crown_row OR p_from_col<>crown_col) THEN
   RAISE EXCEPTION 'Crown Escape: move your Crown while it has a legal square';
  END IF;
  crown_escape_move:=crown_escape_count>0 AND p_from_row=crown_row AND p_from_col=crown_col;
 END IF;

 -- All non-Bulwark pieces may capture any opposing piece, including the Crown.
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
  elsif dy=1 and p_to_row-p_from_row=step and tp<>'null'::jsonb and tp->>'color'<>clr and tp->>'type'='bulwark' then valid_move:=true;
  end if;
 end if;
 if not valid_move then raise exception 'Illegal move for this mark'; end if;
 if typ='bulwark' and ((clr='red' and p_to_row=0) or (clr='blue' and p_to_row=board_size-1)) then
  if p_promotion is null or p_promotion not in ('guardian','strider','weaver','spark','bulwark') then raise exception 'Choose a valid promotion (Crown is not allowed)'; end if;
  fp:=jsonb_set(fp,'{type}',to_jsonb(p_promotion),false);
 elsif p_promotion is not null then raise exception 'Promotion is only available when a Bulwark reaches the far rank';
 end if;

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

  select count(*) into enemy_guardian_count from jsonb_array_elements(b) as br(row_value)
  cross join lateral jsonb_array_elements(br.row_value) as sq(cell_value)
  where sq.cell_value->>'color'=enemy and sq.cell_value->>'type'='guardian';
  if enemy_bulwarks=0 and enemy_guardian_count=0 then win_reason:='Bulwark Break';
  else
   if b->0->0->>'color'=clr then corners:=corners+1; end if;
   if b->0->(board_size-1)->>'color'=clr then corners:=corners+1; end if;
   if b->(board_size-1)->0->>'color'=clr then corners:=corners+1; end if;
   if b->(board_size-1)->(board_size-1)->>'color'=clr then corners:=corners+1; end if;
   if corners=4 then win_reason:='Corner Control'; end if;

   edge_row:=case when clr='red' then 0 else board_size-1 end;
   for cc in 0..board_size-1 loop
    if b->edge_row->cc<>'null'::jsonb and b->edge_row->cc->>'color'=clr and b->edge_row->cc->>'type'='bulwark' then breakthrough_count:=breakthrough_count+1; end if;
   end loop;
   if win_reason is null and breakthrough_count>=4 then win_reason:='Breakthrough'; end if;
   if win_reason is null and enemy_pieces<=3 then win_reason:='Material Supremacy'; end if;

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
  end if;
  if win_reason is not null then winner:=auth.uid(); end if;
 end if;

 update public.marks_matches
 set state=jsonb_build_object('board',b,'turn',next_turn,'moves',
   coalesce(m.state->'moves','[]'::jsonb)||jsonb_build_array(
    typ||' '||chr(65+p_from_col)||(board_size-p_from_row)::text||' → '||
    chr(65+p_to_col)||(board_size-p_to_row)::text||
    CASE WHEN crown_escape_move THEN ' · Crown Escape' ELSE '' END),'win_reason',win_reason),
 status=case when winner is not null then 'finished' else 'active' end,
 winner_id=winner,updated_at=pg_catalog.now()
 where id=p_match_id returning * into m;
 return jsonb_build_object('board',m.state->'board','turn',m.state->>'turn','moves',m.state->'moves',
   'status',m.status,'winner',m.winner_id,'win_reason',m.state->>'win_reason');
end;
$function$;

revoke all on function public.submit_marks_move(uuid,integer,integer,integer,integer,text) from public, anon;
grant execute on function public.submit_marks_move(uuid,integer,integer,integer,integer,text) to authenticated;
