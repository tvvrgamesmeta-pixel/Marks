-- Marks client permission hardening.
-- Keep this in sync with the production migration secure_marks_client_table_permissions.
revoke all privileges on table public.marks_profiles from anon, authenticated;
revoke all privileges on table public.marks_matches from anon, authenticated;
grant select on table public.marks_profiles to authenticated;
grant update (username) on table public.marks_profiles to authenticated;
grant select on table public.marks_matches to authenticated;
revoke all on function public.find_or_create_marks_match() from public, anon;
grant execute on function public.find_or_create_marks_match() to authenticated;
revoke all on function public.submit_marks_move(uuid, integer, integer, integer, integer) from public, anon;
grant execute on function public.submit_marks_move(uuid, integer, integer, integer, integer) to authenticated;
revoke all on function public.process_marks_disconnect(uuid, text) from public, anon;
grant execute on function public.process_marks_disconnect(uuid, text) to authenticated;

-- This helper changes RLS configuration and must never be callable by public API roles.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
