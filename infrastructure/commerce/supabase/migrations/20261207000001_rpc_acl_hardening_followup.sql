-- Commerce follow-up: tighten trigger/event-trigger function ACLs and the
-- updated_at helper search path without changing store RLS semantics.

begin;

create or replace function public.commerce_set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.commerce_set_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_store_last_owner() from public, anon, authenticated;
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;

commit;
