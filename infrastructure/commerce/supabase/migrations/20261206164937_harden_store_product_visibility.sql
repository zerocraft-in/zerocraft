-- Remove the legacy global catalog policy. Product reads must be scoped to
-- the caller's store membership; a status check alone leaks active products
-- across tenants through the Data API.
begin;

drop policy if exists "Public can view active products" on public.products;

-- SECURITY DEFINER helpers in the private schema are policy internals, not
-- public RPC endpoints. Revoke the default PUBLIC EXECUTE grant explicitly.
revoke all on function private.is_store_member(uuid) from public, anon;
revoke all on function private.can_manage_store(uuid) from public, anon;
grant execute on function private.is_store_member(uuid) to authenticated, service_role;
grant execute on function private.can_manage_store(uuid) to authenticated, service_role;

-- These policies are tenant or account policies. Restrict their PostgreSQL
-- target role explicitly so anon never evaluates private helper functions.
alter policy "Store members can read store app settings" on public.app_settings to authenticated;
alter policy "Store owners/admins can manage store app settings" on public.app_settings to authenticated;
alter policy "Store members can manage inventory movements" on public.inventory_movements to authenticated;
alter policy "Store members can manage order items" on public.order_items to authenticated;
alter policy "Customers view own orders" on public.orders to authenticated;
alter policy "Store members can manage orders" on public.orders to authenticated;
alter policy "Store members can manage payments" on public.payments to authenticated;
alter policy "Store members can manage products" on public.products to authenticated;
alter policy "Customers view own record" on public.store_customers to authenticated;
alter policy "Store members can manage customers" on public.store_customers to authenticated;
alter policy "Store members can view store members" on public.store_members to authenticated;
alter policy "Store owners/admins can manage store members" on public.store_members to authenticated;
alter policy "Store admins can manage stores" on public.stores to authenticated;
alter policy "Store members can view their store" on public.stores to authenticated;
alter policy "Store members can manage warehouses" on public.warehouses to authenticated;

commit;
