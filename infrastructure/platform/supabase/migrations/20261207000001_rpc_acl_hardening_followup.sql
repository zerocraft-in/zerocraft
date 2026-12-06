-- Platform follow-up: remove unnecessary external EXECUTE grants while
-- preserving RLS policy and authenticated account-session behavior.

begin;

-- Trigger-only functions are not public RPC APIs.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.handle_user_email_change() from public, anon, authenticated;

-- This trigger only mutates NEW.updated_at and resolves now() from pg_catalog.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

-- Account-session RPCs remain available to signed-in users and trusted server
-- calls, but are not callable anonymously.
revoke all on function public.list_user_sessions() from public, anon;
revoke all on function public.revoke_user_session(uuid) from public, anon;
revoke all on function public.revoke_other_user_sessions() from public, anon;
revoke all on function public.has_password() from public, anon;
grant execute on function public.list_user_sessions() to authenticated, service_role;
grant execute on function public.revoke_user_session(uuid) to authenticated, service_role;
grant execute on function public.revoke_other_user_sessions() to authenticated, service_role;
grant execute on function public.has_password() to authenticated, service_role;

-- This helper is referenced by RLS policies, so anon/authenticated execution is
-- required for policy evaluation. Remove only PUBLIC's implicit grant.
revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to anon, authenticated, service_role;

-- Event-trigger execution is owned by postgres; external roles do not need RPC
-- access. Older databases may not have this optional helper, so keep the ACL
-- hardening idempotent instead of failing a clean migration replay.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;

commit;
