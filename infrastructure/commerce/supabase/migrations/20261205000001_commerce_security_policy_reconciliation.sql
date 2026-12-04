-- Commerce DB: Reconcile legacy workspace-scoped policies (forward-only)
--
-- This migration is the authoritative, repeatable correction for policies that
-- were left too permissive by 20261130000001_workspace_scoped_rls.sql and for
-- the app_settings policies introduced by 20261203000002_commerce_app_settings_rls.sql.
--
-- It does not change data and does not assign store ownership.
--
-- Applied AFTER 20261204000003_store_members_rls_limit1_removal.sql.

-- ------------------------------------------------------------------
-- Preflight: app_settings.store_id must exist before it is referenced
-- ------------------------------------------------------------------
do $$
begin
  if to_regclass('public.app_settings') is null then
    raise exception 'public.app_settings is missing';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'app_settings'
      and column_name = 'store_id'
  ) then
    raise exception 'public.app_settings.store_id is missing; apply 20261203000001 first.';
  end if;

  if to_regclass('public.store_members') is null then
    raise exception 'public.store_members is missing';
  end if;
end $$;

-- ------------------------------------------------------------------
-- app_settings
-- ------------------------------------------------------------------
-- Drop every historical and current policy name before re-creating the
-- row-scoped policies. This makes a re-run safe and prevents a legacy
-- any-store policy from OR-ing with the secure policy.
drop policy if exists "Store members can manage app settings" on public.app_settings;
drop policy if exists "Store members can manage their store's app settings" on public.app_settings;
drop policy if exists "Store members can read store app settings" on public.app_settings;
drop policy if exists "Store owners/admins can manage store app settings" on public.app_settings;

create policy "Store members can read store app settings"
  on public.app_settings for select
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = app_settings.store_id
        and sm.auth_user_id = auth.uid()
    )
  );

create policy "Store owners/admins can manage store app settings"
  on public.app_settings for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = app_settings.store_id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = app_settings.store_id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  );

-- ------------------------------------------------------------------
-- store_members
-- ------------------------------------------------------------------
-- The row-scoped policies are created by
-- 20261204000003_store_members_rls_limit1_removal.sql. Only the legacy
-- any-store policy from 20261130000001 remains to be removed.
drop policy if exists "Store members can manage store members" on public.store_members;

-- ------------------------------------------------------------------
-- inventory_movements
-- ------------------------------------------------------------------
-- Replace the legacy any-store policy with a row-correlated store check.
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
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = inventory_movements.store_id
        and sm.auth_user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------
-- payments
-- ------------------------------------------------------------------
-- Replace the legacy any-store policy with a row-correlated store check.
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
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = payments.store_id
        and sm.auth_user_id = auth.uid()
    )
  );
