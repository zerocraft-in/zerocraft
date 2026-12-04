-- Keep policy-only SECURITY DEFINER helpers out of the exposed public schema.

begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.is_store_member(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.store_members sm
    where sm.store_id = p_store_id
      and sm.auth_user_id = auth.uid()
  );
$$;

create or replace function private.can_manage_store(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.store_members sm
    where sm.store_id = p_store_id
      and sm.auth_user_id = auth.uid()
      and sm.role in ('owner', 'admin')
  );
$$;

grant execute on function private.is_store_member(uuid) to authenticated, service_role;
grant execute on function private.can_manage_store(uuid) to authenticated, service_role;

alter policy "Store members can view store members" on public.store_members
  using (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(store_members.store_id));

alter policy "Store owners/admins can manage store members" on public.store_members
  using (auth.role() = 'authenticated' and store_id is not null and private.can_manage_store(store_members.store_id))
  with check (auth.role() = 'authenticated' and store_id is not null and private.can_manage_store(store_members.store_id));

alter policy "Store members can manage products" on public.products
  using (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(products.store_id))
  with check (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(products.store_id));

alter policy "Store members can manage orders" on public.orders
  using (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(orders.store_id))
  with check (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(orders.store_id));

alter policy "Store members can manage customers" on public.store_customers
  using (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(store_customers.store_id))
  with check (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(store_customers.store_id));

alter policy "Store members can manage warehouses" on public.warehouses
  using (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(warehouses.store_id))
  with check (auth.role() = 'authenticated' and store_id is not null and private.is_store_member(warehouses.store_id));

alter policy "Store members can manage order items" on public.order_items
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.store_id is not null
        and private.is_store_member(o.store_id)
    )
  )
  with check (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.store_id is not null
        and private.is_store_member(o.store_id)
    )
  );

drop function public.is_store_member(uuid);
drop function public.can_manage_store(uuid);

commit;
