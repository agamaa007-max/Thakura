-- Thakura — Harden trigger functions (004_harden_trigger_functions.sql)
-- Trigger functions should not be callable directly via PostgREST RPC.

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_new_organization() from public, anon, authenticated;
revoke execute on function public.handle_updated_at() from public, anon, authenticated;
