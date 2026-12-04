-- Commerce DB: Additive schema for store scoping and settings attribution
-- (forward-only)
--
-- Corrects the Phase 32 findings C2 and A1 without changing any existing
-- data value, without backfilling, and without touching the app_settings
-- primary key:
--
--   C2  order_items had no store_id column; isolation depended solely on
--       joining orders. This adds a nullable, unpopulated store_id so future
--       scoping and (owner-approved) composite foreign keys become possible.
--       RLS continues to derive the tenant boundary from the parent order.
--
--   A1  apps/admin writes `updated_by` on every Commerce app_settings
--       upsert (lib/settings/data.ts), but the column does not exist in any
--       Commerce migration, so every store settings save fails. This adds
--       the column as a plain uuid: a cross-database foreign key to the
--       Platform profiles table is impossible because the two projects are
--       physically separate databases.
--
-- Existing rows keep store_id = NULL / updated_by = NULL (quarantined and
-- unattributed) until explicitly assigned. No blanket backfill is performed.
--
-- The PRIMARY KEY (key) on app_settings is intentionally unchanged: the
-- composite (store_id, key) design is an unapproved owner decision
-- (PHASE_32 P38-D16).
--
-- Applied AFTER 20261205000002_commerce_rpc_security_hardening.sql.

-- ------------------------------------------------------------------
-- C2: order_items.store_id (additive, no backfill)
-- ------------------------------------------------------------------
alter table public.order_items
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists order_items_store_id_idx
  on public.order_items(store_id);

-- ------------------------------------------------------------------
-- A1: app_settings.updated_by (additive, no backfill, no cross-database FK)
-- ------------------------------------------------------------------
alter table public.app_settings
  add column if not exists updated_by uuid;
