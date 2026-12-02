-- Commerce DB: Workspace-scoped RLS policies (additive, defense in depth)
--
-- Existing policies use auth.role() = 'service_role' which bypasses ALL RLS.
-- Server-side code already performs authorization, but these policies add
-- defense in depth for direct database access.
--
-- Applied AFTER existing migrations. Does not modify existing data.

-- ------------------------------------------------------------------
-- products: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role can manage products" on public.products;

create policy "Store members can manage products"
  on public.products for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- orders: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages orders" on public.orders;
drop policy if exists "Service role manages order items" on public.order_items;

create policy "Store members can manage orders"
  on public.orders for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

create policy "Store members can manage order items"
  on public.order_items for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- store_customers: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages customers" on public.store_customers;

create policy "Store members can manage customers"
  on public.store_customers for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- app_settings: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages app settings" on public.app_settings;

create policy "Store members can manage app settings"
  on public.app_settings for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- warehouses: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages warehouses" on public.warehouses;

create policy "Store members can manage warehouses"
  on public.warehouses for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- store_members: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages store members" on public.store_members;

create policy "Store members can manage store members"
  on public.store_members for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- inventory_movements: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages inventory movements" on public.inventory_movements;

create policy "Store members can manage inventory movements"
  on public.inventory_movements for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- payments: scope to store members
-- ------------------------------------------------------------------
drop policy if exists "Service role manages payments" on public.payments;

create policy "Store members can manage payments"
  on public.payments for all
  using (
    auth.role() = 'service_role'
    or (
      auth.role() = 'authenticated'
      and exists (
        select 1 from public.store_members sm
        where sm.auth_user_id = auth.uid()
      )
    )
  );
