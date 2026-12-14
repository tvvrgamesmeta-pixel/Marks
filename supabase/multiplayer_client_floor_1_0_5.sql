-- Marks multiplayer client floor: 1.0.5 (includes beta 1.0.5.1).
-- Clients send x-marks-version on every Supabase Data API request.
-- Local bot games and saved local games do not use these multiplayer RPCs.

create or replace function public.marks_client_version_allowed()
returns boolean
language plpgsql stable security invoker set search_path = ''
as $function$
declare
  request_headers jsonb;
  client_version text;
  parsed_version integer[];
begin
  request_headers := coalesce(
    nullif(current_setting('request.headers', true), '')::jsonb,
    '{}'::jsonb
  );
  client_version := request_headers ->> 'x-marks-version';

  if client_version is null
     or client_version !~ '^[0-9]+(\.[0-9]+){2,3}$' then
    return false;
  end if;

  parsed_version := string_to_array(client_version, '.')::integer[];
  return parsed_version >= array[1,0,5]::integer[];
end;
$function$;

revoke all on function public.marks_client_version_allowed() from public, anon, authenticated;

do $block$
declare
  target record;
  marker text := chr(10) || 'begin' || chr(10);
  guard text := '  if not public.marks_client_version_allowed() then' || chr(10) ||
                '    raise exception ''Online multiplayer requires Marks 1.0.5 or newer.'';' || chr(10) ||
                '  end if;' || chr(10);
  at_pos integer;
  updated_definition text;
begin
  for target in
    select p.oid, pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'find_or_create_marks_match',
        'submit_marks_move',
        'process_marks_disconnect'
      )
  loop
    if position('public.marks_client_version_allowed()' in target.definition) = 0 then
      at_pos := strpos(target.definition, marker);
      if at_pos = 0 then
        raise exception 'Could not locate function body for OID %', target.oid;
      end if;
      updated_definition := overlay(
        target.definition placing marker || guard
        from at_pos for length(marker)
      );
      execute updated_definition;
    end if;
  end loop;
end;
$block$;

notify pgrst, 'reload schema';
