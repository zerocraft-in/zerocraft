-- Commerce DB: Add store_id to app_settings (additive)
--
-- Adds store_id column to commerce public.app_settings so settings can be
-- scoped to specific stores. Existing rows are left with NULL store_id
-- until explicitly assigned. No backfill is performed.
--
-- Applied AFTER 20261201000002_commerce_rls_policies.sql.

-- ------------------------------------------------------------------
-- app_settings: add store_id
-- ------------------------------------------------------------------
alter table public.app_settings
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists app_settings_store_id_idx
  on public.app_settings(store_id);
