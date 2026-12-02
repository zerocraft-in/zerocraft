-- Commerce DB: Store-scoped RLS policies for app_settings (additive)
--
-- Replaces the permissive "Store members can manage app settings" policy
-- from 20261201000002_commerce_rls_policies.sql which allowed any
-- authenticated store member to read/write ALL commerce app_settings
-- regardless of store ownership.
--
-- Applied AFTER 20261203000001_add_store_id_to_commerce_app_settings.sql.

-- ------------------------------------------------------------------
-- app_settings: replace permissive policy with store-scoped policies
-- ------------------------------------------------------------------
drop policy if exists "Store members can manage app settings" on public.app_settings;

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
