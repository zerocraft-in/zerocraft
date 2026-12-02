# ZEROCRAFT ADMIN — PHASE 17.9 COMMERCE OWNERSHIP DESIGN

## Executive Summary

This document establishes a safe, evidence-based ownership reconciliation design for all Commerce tables. No backfills are performed under this plan. All assignments require manual review and verification against production data before execution.

## 1. Commerce Tables with store_id

Migration `20261201000001_add_store_id_to_tables.sql` adds `store_id` columns to 7 Commerce tables and backfills ALL existing rows to the default store (slug='store').

| Table | store_id Column | Backfilled? | Classification |
|-------|----------------|-------------|----------------|
| stores | YES (PK) | N/A — reference table | N/A |
| products | YES | YES (default store) | UNSUPPORTED |
| orders | YES | YES (default store) | UNSUPPORTED |
| store_customers | YES | YES (default store) | PARTIALLY SUPPORTED |
| warehouses | YES | YES (default store) | UNSUPPORTED |
| store_members | YES | YES (default store) | PARTIALLY SUPPORTED |
| inventory_movements | YES | YES (default store) | PARTIALLY SUPPORTED |
| payments | YES | YES (default store) | PARTIALLY SUPPORTED |

---

## 2. Table-by-Table Ownership Analysis

### 2.1 stores

**Migration:** `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| slug | text | NOT NULL, unique |
| name | text | NOT NULL |
| owner_id | uuid | |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

- **Created:** Yes, default store inserted with slug='store', name='Zerocraft Store'
- **Ownership:** stores is the reference table for store_id foreign keys in commerce tables
- **Default store insert:** `INSERT INTO public.stores (slug, name) VALUES ('store', 'Zerocraft Store') ON CONFLICT (slug) DO NOTHING`

**Classification:** REFERENCE TABLE — stores defines the store ownership root. All other commerce tables reference stores.id via store_id.

---

### 2.2 products

**Migration:** `20261127000001_products.sql` (original) + `20261201000001_add_store_id_to_tables.sql` (store_id added)

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | NOT NULL |
| slug | text | NOT NULL, unique |
| ... | | |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** NO — no creator column exists
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store (slug='store')
- **Creator identity establishes workspace ownership:** NO — no created_by column exists
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column. All existing products have store_id set to the default store via backfill, but this assumption is unverified.

---

### 2.3 orders

**Migration:** `20261127000002_orders.sql` + `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| order_number | text | NOT NULL, unique |
| customer_id | uuid | |
| customer_email | text | NOT NULL |
| customer_name | text | NOT NULL |
| customer_phone | text | |
| status | text | NOT NULL |
| payment_status | text | NOT NULL |
| ... | | |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** NO — no creator column exists
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store
- **Creator identity establishes workspace ownership:** NO — no created_by column
- **Other ownership evidence:** customer_email could potentially map to a user, but no direct link to store_members exists in the orders table

**Classification:** UNSUPPORTED — no created_by column. All existing orders have store_id set to the default store via backfill, but this assumption is unverified.

---

### 2.4 store_customers

**Migration:** `20261127000003_customers.sql` + `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| auth_user_id | uuid | unique |
| email | text | NOT NULL, unique |
| full_name | text | |
| phone | text | |
| total_orders | integer | DEFAULT 0 |
| total_spent_paise | integer | DEFAULT 0 |
| addresses | jsonb | DEFAULT '[]' |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** NO — uses auth_user_id instead
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store
- **Creator identity establishes workspace ownership:** PARTIALLY — auth_user_id references auth.users, not profiles. No direct link to workspace_members. However, store_members links auth_user_id to store_id.
- **Other ownership evidence:** auth_user_id can be joined to store_members.auth_user_id → store_members.store_id

**Classification:** PARTIALLY SUPPORTED — auth_user_id → store_members.store_id provides ownership path, but only if the customer has a store_members row. Backfill not performed; all existing rows have store_id set to default store via backfill.

---

### 2.5 warehouses

**Migration:** `20261128000004_store_settings.sql` + `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | NOT NULL |
| code | text | NOT NULL, unique |
| is_default | boolean | NOT NULL, default false |
| is_active | boolean | NOT NULL, default true |
| address | jsonb | NOT NULL, default '{}' |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** NO — no creator column exists
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store
- **Creator identity establishes workspace ownership:** NO — no created_by column exists
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column. All existing warehouses have store_id set to the default store via backfill, but this assumption is unverified.

---

### 2.6 store_members

**Migration:** `20261128000004_store_settings.sql` + `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| auth_user_id | uuid | unique |
| email | text | NOT NULL, unique |
| full_name | text | |
| role | text | DEFAULT 'viewer' |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** NO — uses auth_user_id instead
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store
- **Creator identity establishes workspace ownership:** PARTIALLY — auth_user_id references auth.users, not profiles. No direct link to workspace_members. However, store_members defines the store membership directly.
- **Other ownership evidence:** auth_user_id can be joined to store_members.auth_user_id → store_members.store_id

**Classification:** PARTIALLY SUPPORTED — store_members defines the store membership directly via store_id. After backfill, all rows have store_id set to default store. This assumption is unverified.

---

### 2.7 inventory_movements

**Migration:** `20261129000001_inventory_movements.sql` + `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| product_id | uuid | REFERENCES public.products(id) ON DELETE SET NULL |
| warehouse_id | uuid | REFERENCES public.warehouses(id) ON DELETE SET NULL |
| type | text | NOT NULL |
| quantity_delta | integer | NOT NULL |
| quantity_after | integer | NOT NULL |
| reference_type | text | |
| reference_id | text | |
| notes | text | |
| created_by | uuid | |
| created_at | timestamptz | NOT NULL |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** YES — exists as a plain uuid column (no FK constraint visible in migration)
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store
- **Creator identity establishes workspace ownership:** PARTIALLY — created_by → profiles.id → workspace_members.workspace_id. But this maps to studio workspace, not commerce store.
- **Other ownership evidence:** product_id → products.store_id (after migration), warehouse_id → warehouses.store_id (after migration)

**Classification:** PARTIALLY SUPPORTED — store_id can be derived from product_id or warehouse_id relationships after migration. created_by maps to studio workspace, not commerce store.

---

### 2.8 payments

**Migration:** `20261129000002_payments.sql` + `20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| order_id | uuid | REFERENCES public.orders(id) ON DELETE SET NULL |
| provider | text | NOT NULL |
| provider_id | text | |
| amount_paise | integer | NOT NULL |
| currency | text | NOT NULL, default 'INR' |
| status | text | NOT NULL, default 'pending' |
| raw_response | jsonb | NOT NULL, default '{}' |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| store_id | uuid | ADDED by 20261201000001, REFERENCES public.stores(id) |

- **created_by column:** NO — no creator column exists
- **store_id column:** YES — added by migration 20261201000001
- **Backfilled:** YES — all rows set to default store
- **Creator identity establishes workspace ownership:** NO — no created_by column exists
- **Other ownership evidence:** order_id → orders.store_id (after migration)

**Classification:** PARTIALLY SUPPORTED — store_id can be derived from order_id → orders.store_id after migration. But the default-store backfill assumption is unverified.

---

### 2.9 commerce app_settings

**Migration:** `20261128000004_store_settings.sql` + `20261203000001_add_store_id_to_commerce_app_settings.sql`

| Column | Type | Notes |
|--------|------|-------|
| key | text | PK |
| value | jsonb | NOT NULL, default '{}' |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |
| store_id | uuid | ADDED by 20261203000001, REFERENCES public.stores(id) |

- **created_by column:** NO
- **store_id column:** YES — added by migration 20261203000001
- **Backfilled:** NO — existing rows have store_id = NULL
- **Creator identity establishes workspace ownership:** NO — no created_by column
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column, no backfill performed. Existing rows have store_id = NULL and are inaccessible via store-scoped RLS.

---

## 3. Default-Store Backfill Analysis

**Migration:** `20261201000001_add_store_id_to_tables.sql` (lines 99-107)

All existing commerce records are backfilled to the default store:

```sql
update public.products set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.orders set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.store_customers set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.warehouses set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.store_members set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.inventory_movements set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.payments set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
```

### Backfill Assumptions

| Assumption | Evidence | Verified? |
|------------|----------|-----------|
| All existing commerce data belongs to one store | Migration backfills all rows to slug='store' | NO |
| The default store (slug='store') is the correct store for all existing data | Migration inserts default store with slug='store' | NO |
| Multiple stores did not exist before this migration | No evidence of prior multi-store data model | NO |

**Conclusion:** The default-store backfill assumption CANNOT be independently established from source code. All existing commerce records are assigned to the default store, but this may be incorrect if multiple stores existed before the migration.

---

## 4. Commerce app_settings

**Original:** `infrastructure/commerce/supabase/migrations/20261128000004_store_settings.sql`

| Column | Type | Notes |
|--------|------|-------|
| key | text | PK |
| value | jsonb | NOT NULL, default '{}' |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261203000001_add_store_id_to_commerce_app_settings.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **created_by column:** NO
- **store_id column:** YES — added by migration 20261203000001
- **Backfilled:** NO — existing rows have store_id = NULL
- **Creator identity establishes workspace ownership:** NO — no created_by column
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column, no backfill performed. Existing rows have store_id = NULL and are inaccessible via store-scoped RLS.

### Settings Key Classification

| Settings Key | Store-Specific? | Sensitive? |
|-------------|-----------------|------------|
| store.general | Yes | No |
| store.inventory | Yes | No |
| store.payments | Yes | No (contains payment method configuration) |
| store.shipping | Yes | No |
| store.integrations | Yes | Contains key IDs (publishable keys, not secrets) |

No payment-provider private keys or access tokens are stored in commerce app_settings. Integration settings contain only non-secret identifiers (key IDs, publishable keys).

---

## 5. Unresolved Records Summary

| Table | store_id Status | Ownership Evidence | Classification |
|-------|----------------|-------------------|----------------|
| products | Default store (backfilled) | None — no created_by column | UNSUPPORTED |
| orders | Default store (backfilled) | None — no created_by column | UNSUPPORTED |
| store_customers | Default store (backfilled) | auth_user_id → store_members.store_id | PARTIALLY SUPPORTED |
| warehouses | Default store (backfilled) | None — no created_by column | UNSUPPORTED |
| store_members | Default store (backfilled) | Direct store_members.store_id | PARTIALLY SUPPORTED |
| inventory_movements | Default store (backfilled) | created_by → profiles → workspace_members (studio) | PARTIALLY SUPPORTED |
| payments | Default store (backfilled) | order_id → orders.store_id | PARTIALLY SUPPORTED |
| app_settings | NULL (no backfill) | None — no created_by column | UNSUPPORTED |

---

## 6. Safe Manual Reconciliation Procedure

**Do NOT perform automated backfills.** The following procedure should be followed:

### Step 1: Audit existing records by store_id

```sql
-- Count records by store_id per table
SELECT 'products' as table_name, store_id, count(*) FROM public.products GROUP BY store_id;
-- Repeat for orders, store_customers, warehouses, store_members, inventory_movements, payments
```

### Step 2: Verify default-store assumption

For commerce, verify that all existing records legitimately belong to the default store (slug='store') by cross-referencing with business context.

### Step 3: Assign store_id individually

```sql
UPDATE public.products
SET store_id = 'verified-store-uuid'
WHERE id = 'specific-product-uuid'
  AND store_id IS NULL;
```

### Step 4: Verify RLS accessibility

Query the record as the appropriate store member to confirm RLS allows access.

### Step 5: Document all assignments

Maintain a mapping of record ID → assigned store_id for audit purposes.

---

## 6. Conclusion

- **No ownership mappings have been invented or backfilled** under this audit
- **Commerce default-store backfill** assumes all existing commerce data belongs to one store — this assumption CANNOT be independently established from source code
- **Platform records** have NULL workspace_id and require manual ownership assignment
- **Composite FKs are missing** for parent-child tenant integrity — application-level validation is the only protection

**Database-level verification:** NOT performed (no database access permitted).
