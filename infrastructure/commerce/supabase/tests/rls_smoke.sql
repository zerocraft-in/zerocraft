-- Local-only transactional store boundary smoke test.
-- Run with: supabase db query --file tests/rls_smoke.sql
begin;

set local role postgres;

insert into public.stores (id, slug, name)
values
  ('00000000-0000-0000-0000-000000000401', 'rls-store-a', 'RLS Store A'),
  ('00000000-0000-0000-0000-000000000402', 'rls-store-b', 'RLS Store B');

insert into public.store_members (id, auth_user_id, email, role, store_id)
values
  ('00000000-0000-0000-0000-000000000411', '00000000-0000-0000-0000-000000000101', 'rls-a@example.test', 'owner', '00000000-0000-0000-0000-000000000401'),
  ('00000000-0000-0000-0000-000000000412', '00000000-0000-0000-0000-000000000102', 'rls-b@example.test', 'owner', '00000000-0000-0000-0000-000000000402');

insert into public.products (id, name, slug, price_paise, status, store_id)
values
  ('00000000-0000-0000-0000-000000000421', 'RLS Product A', 'rls-product-a', 100, 'active', '00000000-0000-0000-0000-000000000401'),
  ('00000000-0000-0000-0000-000000000422', 'RLS Product B', 'rls-product-b', 100, 'active', '00000000-0000-0000-0000-000000000402');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  if (select count(*) from public.products) <> 0 then
    raise exception 'anonymous product read was not denied';
  end if;
  if (select count(*) from public.list_public_products('00000000-0000-0000-0000-000000000401')) <> 1 then
    raise exception 'store-scoped public catalog did not return Store A products';
  end if;
  if (select count(*) from public.list_public_products('00000000-0000-0000-0000-000000000402')) <> 1 then
    raise exception 'store-scoped public catalog did not return Store B products';
  end if;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000101"}';
do $$
begin
  if (select count(*) from public.products) <> 1 then
    raise exception 'store member product read was not filtered';
  end if;
end;
$$;

do $$
begin
  begin
    insert into public.products (id, name, slug, price_paise, status, store_id)
    values ('00000000-0000-0000-0000-000000000423', 'cross-boundary write', 'rls-product-c', 100, 'draft', '00000000-0000-0000-0000-000000000402');
    raise exception 'cross-store product write was allowed';
  exception when others then
    null;
  end;
end;
$$;

rollback;
