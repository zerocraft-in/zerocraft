-- Local-only transactional tenant boundary smoke test.
-- Run with: supabase db query --file tests/rls_smoke.sql
begin;

set local role postgres;

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data,
  raw_user_meta_data, created_at, updated_at
)
values
  ('00000000-0000-0000-0000-000000000101', 'authenticated', 'authenticated', 'rls-a@example.test', now(), '{}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000102', 'authenticated', 'authenticated', 'rls-b@example.test', now(), '{}', '{}', now(), now());

update public.profiles set role = 'owner'
where id in ('00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000102');

insert into public.workspaces (id, slug, name, kind, owner_id)
values
  ('00000000-0000-0000-0000-000000000201', 'rls-a', 'RLS A', 'custom', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000202', 'rls-b', 'RLS B', 'custom', '00000000-0000-0000-0000-000000000102');

insert into public.workspace_members (workspace_id, profile_id, role)
values
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000101', 'owner'),
  ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000102', 'owner');

insert into public.clients (id, name, workspace_id)
values
  ('00000000-0000-0000-0000-000000000301', 'RLS A client', '00000000-0000-0000-0000-000000000201'),
  ('00000000-0000-0000-0000-000000000302', 'RLS B client', '00000000-0000-0000-0000-000000000202');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  if (select count(*) from public.clients) <> 0 then
    raise exception 'anonymous client read was not denied';
  end if;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000101"}';
do $$
begin
  if (select count(*) from public.clients) <> 1 then
    raise exception 'cross-workspace client read was not filtered';
  end if;
end;
$$;

do $$
begin
  begin
    insert into public.clients (id, name, workspace_id)
    values ('00000000-0000-0000-0000-000000000303', 'cross-boundary write', '00000000-0000-0000-0000-000000000202');
    raise exception 'cross-workspace client write was allowed';
  exception when others then
    null;
  end;
end;
$$;

rollback;
