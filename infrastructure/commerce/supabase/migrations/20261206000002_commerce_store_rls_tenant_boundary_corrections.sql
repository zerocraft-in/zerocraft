-- Commerce DB: Tenant-boundary RLS corrections (forward-only)
--
-- Corrects the Phase 32 findings C1, C3, C4, C5, C8 and the Phase 33 finding
-- C9 without changing any data value and without assigning store ownership:
--
--   C1  products / orders / store_customers / warehouses used a
--       `with check (... limit 1)` subquery that selected an arbitrary store
--       membership instead of testing the row's own store_id. Replaced with
--       row-correlated SECURITY DEFINER checks; USING and WITH CHECK now
--       enforce the same boundary.
--
--   C3  The 20261204000003 self-update branch (`not exists ... role <>`)
--       is vacuous while store_members.auth_user_id is globally unique, so
--       an admin could promote themselves to owner with one direct UPDATE.
--       Direct member writes are revoked and the write policy now requires
--       the caller to be an owner/admin of the row's store.
--
--   C4  Direct INSERT/UPDATE/DELETE on store_members bypassed the atomic
--       last-owner RPCs. Revoked from anon/authenticated and backed by a
--       last-owner trigger as defence in depth.
--
--   C5  The legacy any-member policies from 20261130000001 are superseded in
--       the chain; this migration re-asserts row-scoped policies so an
--       environment that ends up with a partially applied tail cannot keep
--       the any-member versions.
--
--   C8  20261202000001 and 20261204000003 are superseded by these policies;
--       neither file is edited.
--
--   C9  (found in Phase 33) The store_members policies queried the
--       store_members table from inside their own policy expressions, which
--       raises PostgreSQL 42P17 "infinite recursion detected in policy" at
--       runtime for any authenticated read. All membership lookups now go
--       through SECURITY DEFINER helpers, the documented fix.
--
-- Ownership rules are preserved: no store_id value is written or changed by
-- this migration, NULL/unclassified rows stay quarantined (invisible to
-- authenticated callers, reachable only via service_role), and no RLS is
-- weakened for them.
--
-- Applied AFTER 20261206000001_commerce_store_schema_additions.sql.

-- ------------------------------------------------------------------
-- SECURITY DEFINER helpers (the PostgreSQL-documented fix for
-- 42P17 policy recursion: the inner read runs as the table owner
-- and is not re-subject to RLS)
-- ------------------------------------------------------------------

-- True when the caller is a member (any role) of the store.
create or replace function public.is_store_member(p_store_id uuid)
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

-- True when the caller is an owner/admin member of the store.
create or replace function public.can_manage_store(p_store_id uuid)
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

revoke all on function public.is_store_member(uuid) from public, anon;
revoke all on function public.can_manage_store(uuid) from public, anon;

grant execute on function public.is_store_member(uuid) to authenticated;
grant execute on function public.can_manage_store(uuid) to authenticated;

grant execute on function public.is_store_member(uuid) to service_role;
grant execute on function public.can_manage_store(uuid) to service_role;

-- ------------------------------------------------------------------
-- store_members: recursion-free reads, owner/admin-only writes (C3, C9)
-- ------------------------------------------------------------------
drop policy if exists "Store members can view store members" on public.store_members;
create policy "Store members can view store members"
  on public.store_members for select
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(store_members.store_id)
  );

drop policy if exists "Store owners/admins can manage store members" on public.store_members;
create policy "Store owners/admins can manage store members"
  on public.store_members for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.can_manage_store(store_members.store_id)
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.can_manage_store(store_members.store_id)
  );

-- ------------------------------------------------------------------
-- C4: member-table direct DML must not bypass the atomic RPCs
-- ------------------------------------------------------------------
revoke insert, update, delete on public.store_members from anon, authenticated;

-- ------------------------------------------------------------------
-- C1 + C5: store-owned tables — row-correlated boundary, no LIMIT 1
-- ------------------------------------------------------------------
-- USING and WITH CHECK enforce the same boundary: the caller must be a
-- member of the store that owns the row. NULL-tenant rows stay quarantined.

drop policy if exists "Store members can manage products" on public.products;
create policy "Store members can manage products"
  on public.products for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(products.store_id)
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(products.store_id)
  );

drop policy if exists "Store members can manage orders" on public.orders;
create policy "Store members can manage orders"
  on public.orders for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(orders.store_id)
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(orders.store_id)
  );

drop policy if exists "Store members can manage customers" on public.store_customers;
create policy "Store members can manage customers"
  on public.store_customers for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(store_customers.store_id)
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(store_customers.store_id)
  );

drop policy if exists "Store members can manage warehouses" on public.warehouses;
create policy "Store members can manage warehouses"
  on public.warehouses for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(warehouses.store_id)
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and public.is_store_member(warehouses.store_id)
  );

-- order_items keeps the parent-order-derived boundary (stronger than a
-- denormalized column): the parent order's store must be one the caller
-- belongs to. USING and WITH CHECK are equivalent.
drop policy if exists "Store members can manage order items" on public.order_items;
create policy "Store members can manage order items"
  on public.order_items for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.store_id is not null
        and public.is_store_member(o.store_id)
    )
  )
  with check (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.store_id is not null
        and public.is_store_member(o.store_id)
    )
  );

-- ------------------------------------------------------------------
-- C4: last-owner trigger (defence in depth behind the RPCs)
-- ------------------------------------------------------------------
-- Blocks any remaining write path (e.g. a future service-role code path)
-- from demoting or removing the final owner of a store while that owner's
-- auth user still exists. When the auth user is already deleted (the app
-- deletes the auth account before cleaning up the membership row), the row
-- delete is allowed through: blocking it would only leave a dangling owner
-- row pointing at a deleted user.
create or replace function public.enforce_store_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_count integer;
  v_user_exists boolean;
begin
  if TG_OP = 'UPDATE' and OLD.role = 'owner' and NEW.role <> 'owner' then
    select exists (
      select 1 from auth.users u where u.id = OLD.auth_user_id
    ) into v_user_exists;

    if v_user_exists then
      perform pg_advisory_xact_lock(hashtext('store_member:' || OLD.store_id::text));
      select count(*) into v_owner_count
      from public.store_members sm
      where sm.store_id = OLD.store_id
        and sm.role = 'owner'
        and sm.id <> OLD.id;
      if v_owner_count < 1 then
        raise exception 'This is the only owner. Give someone else owner access first.'
          using errcode = '42501';
      end if;
    end if;
  elsif TG_OP = 'DELETE' and OLD.role = 'owner' then
    select exists (
      select 1 from auth.users u where u.id = OLD.auth_user_id
    ) into v_user_exists;

    if v_user_exists then
      perform pg_advisory_xact_lock(hashtext('store_member:' || OLD.store_id::text));
      select count(*) into v_owner_count
      from public.store_members sm
      where sm.store_id = OLD.store_id
        and sm.role = 'owner'
        and sm.id <> OLD.id;
      if v_owner_count < 1 then
        raise exception 'This is the only owner. Give someone else owner access first.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return coalesce(NEW, OLD);
end;
$$;

drop trigger if exists enforce_store_last_owner on public.store_members;
create trigger enforce_store_last_owner
  before update of role or delete on public.store_members
  for each row execute function public.enforce_store_last_owner();
