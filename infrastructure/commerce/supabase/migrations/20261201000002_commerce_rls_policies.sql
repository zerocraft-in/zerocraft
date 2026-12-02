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
drop policy if exists "Admins can manage stores" on public.stores;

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
-- app_settings (commerce): scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage app settings" on public.app_settings;

create policy "Store members can manage app settings"
  on public.app_settings for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.auth_user_id = auth.uid()
    )
  )
  with check (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.auth_user_id = auth.uid()
    )
  );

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

-- ------------------------------------------------------------------
-- store_members: restrict UPDATE/DELETE to owners/admins
-- Prevent members from escalating their own roles
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage store members" on public.store_members;

create policy "Store members can view store members"
  on public.store_members for select
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = store_members.store_id
        and sm.auth_user_id = auth.uid()
    )
  );

create policy "Store owners/admins can manage store members"
  on public.store_members for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = store_members.store_id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  )
  with check (
    store_id is not null
    and store_id = (
      select sm.store_id from public.store_members sm
      where sm.auth_user_id = auth.uid()
      limit 1
    )
    and (
      -- Allow owners/admins to update any member
      exists (
        select 1 from public.store_members sm
        where sm.store_id = store_members.store_id
          and sm.auth_user_id = auth.uid()
          and sm.role in ('owner', 'admin')
      )
      -- Members can only update their own non-role fields
      or (
        auth.uid() = store_members.auth_user_id
        and store_members.role = (
          select sm.role from public.store_members sm
          where sm.auth_user_id = auth.uid()
          and sm.store_id = store_members.store_id
          limit 1
        )
      )
    )
  );

-- ------------------------------------------------------------------
-- inventory_movements: scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage inventory movements" on public.inventory_movements;

create policy "Store members can manage inventory movements"
  on public.inventory_movements for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = inventory_movements.store_id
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
-- payments: scope all operations to store members
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage payments" on public.payments;

create policy "Store members can manage payments"
  on public.payments for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = payments.store_id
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
