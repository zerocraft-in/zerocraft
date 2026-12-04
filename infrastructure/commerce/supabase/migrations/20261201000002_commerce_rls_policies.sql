-- Commerce DB: Store-scoped RLS policies (replaces 20261130000001)
--
-- Replaces the previous commerce workspace-scoped RLS migration. Uses store
-- membership via store_members table instead of hardcoded assumptions.
--
-- Applied AFTER 20261201000001_add_store_id_to_tables.sql.

-- ------------------------------------------------------------------
-- stores: scope select to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can view stores" on public.stores;
drop policy if exists "Store admins can manage stores" on public.stores;

create policy "Store members can view their store"
  on public.stores for select
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = stores.id
        and sm.auth_user_id = auth.uid()
    )
  );

create policy "Store admins can manage stores"
  on public.stores for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = stores.id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  )
  with check (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = stores.id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  );

-- ------------------------------------------------------------------
-- products: scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage products" on public.products;
drop policy if exists "Public can view active products" on public.products;

create policy "Public can view active products"
  on public.products for select
  using (status = 'active');

create policy "Store members can manage products"
  on public.products for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = products.store_id
        and sm.auth_user_id = auth.uid()
    )
  )
  with check (
    store_id is not null
    and store_id = (
      select sm.store_id from public.store_members sm
      where sm.auth_user_id = auth.uid()
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- orders: scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage orders" on public.orders;
drop policy if exists "Customers view own orders" on public.orders;

create policy "Customers view own orders"
  on public.orders for select
  using (customer_email = (select email from auth.users where id = auth.uid()));

create policy "Store members can manage orders"
  on public.orders for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = orders.store_id
        and sm.auth_user_id = auth.uid()
    )
  )
  with check (
    store_id is not null
    and store_id = (
      select sm.store_id from public.store_members sm
      where sm.auth_user_id = auth.uid()
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- order_items: scope all operations to store members (inherits from orders)
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage order items" on public.order_items;

create policy "Store members can manage order items"
  on public.order_items for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.orders o
      join public.store_members sm on sm.store_id = o.store_id
      where o.id = order_items.order_id
        and sm.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.orders o
      join public.store_members sm on sm.store_id = o.store_id
      where o.id = order_items.order_id
        and sm.auth_user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------
-- store_customers: scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage customers" on public.store_customers;
drop policy if exists "Customers view own record" on public.store_customers;

create policy "Customers view own record"
  on public.store_customers for select
  using (auth_user_id = auth.uid());

create policy "Store members can manage customers"
  on public.store_customers for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = store_customers.store_id
        and sm.auth_user_id = auth.uid()
    )
  )
  with check (
    store_id is not null
    and store_id = (
      select sm.store_id from public.store_members sm
      where sm.auth_user_id = auth.uid()
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- app_settings (Commerce): remove the legacy permissive policy only
-- ------------------------------------------------------------------
-- app_settings.store_id is added later by
-- 20261203000001_add_store_id_to_commerce_app_settings.sql. Creating the
-- store-scoped policies here would fail on a fresh replay because the column
-- does not exist yet. The scoped policies are created by
-- 20261203000002_commerce_app_settings_rls.sql and reconciled idempotently by
-- 20261205000001_commerce_security_policy_reconciliation.sql.
drop policy if exists "Store members can manage app settings" on public.app_settings;

-- ------------------------------------------------------------------
-- warehouses: scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage warehouses" on public.warehouses;

create policy "Store members can manage warehouses"
  on public.warehouses for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = warehouses.store_id
        and sm.auth_user_id = auth.uid()
    )
  )
  with check (
    store_id is not null
    and store_id = (
      select sm.store_id from public.store_members sm
      where sm.auth_user_id = auth.uid()
      limit 1
    )
  );