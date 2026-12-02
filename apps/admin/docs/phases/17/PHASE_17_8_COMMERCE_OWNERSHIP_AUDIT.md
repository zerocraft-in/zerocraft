# ZEROCRAFT ADMIN — PHASE 17.8 COMMERCE OWNERSHIP AUDIT

## Executive Summary

This report documents the ownership schema for all commerce tables, based on static inspection of CREATE TABLE and ALTER TABLE migration files. No database access was performed. Actual record ownership remains unknown.

## 1. Commerce Table Schema Analysis

### 1.1 stores (created by `20261201000001_add_store_id_to_tables.sql`)

**File:** `infrastructure/commerce/supabase/migrations/20261201000001_add_store_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| slug | text | NOT NULL, unique |
| name | text | NOT NULL |
| owner_id | uuid | |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

- **Default store inserted:** slug='store', name='Zerocraft Store' (via `ON CONFLICT (slug) DO NOTHING`)
- **Purpose:** Commerce equivalent of platform workspaces

### 1.2 products (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261127000001_products.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| name | text | NOT NULL |
| slug | text | NOT NULL, unique |
| description | text | |
| price_paise | integer | NOT NULL, check >= 0 |
| compare_at_price_paise | integer | |
| cost_paise | integer | |
| sku | text | unique |
| barcode | text | |
| category | text | |
| images | text[] | DEFAULT '{}' |
| tags | text[] | DEFAULT '{}' |
| status | text | DEFAULT 'draft' |
| track_inventory | boolean | DEFAULT true |
| stock_quantity | integer | NOT NULL, default 0 |
| low_stock_threshold | integer | DEFAULT 5 |
| weight_grams | integer | |
| seo_title | text | |
| seo_description | text | |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** NO — no creator column exists on products
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** NO — no created_by column exists
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column. All existing products have store_id set to the default store via backfill, but this assumption is unverified.

### 1.3 orders (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261127000002_orders.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| order_number | text | NOT NULL, unique |
| customer_id | uuid | |
| customer_email | text | NOT NULL |
| customer_name | text | NOT NULL |
| customer_phone | text | |
| status | text | DEFAULT 'pending' |
| payment_status | text | DEFAULT 'pending' |
| subtotal_paise | integer | NOT NULL, default 0 |
| discount_paise | integer | NOT NULL, default 0 |
| shipping_paise | integer | NOT NULL, default 0 |
| tax_paise | integer | NOT NULL, default 0 |
| total_paise | integer | NOT NULL, default 0 |
| shipping_address | jsonb | |
| payment_provider | text | check constraint |
| payment_id | text | |
| tracking_number | text | |
| notes | text | |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** NO — no creator column exists
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** NO — no created_by column
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column. All existing orders have store_id set to the default store via backfill, but this assumption is unverified.

### 1.4 store_customers (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261127000003_customers.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| auth_user_id | uuid | unique |
| email | text | NOT NULL, unique |
| full_name | text | |
| phone | text | |
| total_orders | integer | DEFAULT 0 |
| total_spent_paise | integer | DEFAULT 0 |
| addresses | jsonb | DEFAULT '[]' |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** NO — uses auth_user_id instead
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** PARTIALLY — auth_user_id references auth.users, not profiles. No direct link to workspace_members. However, store_members links auth_user_id to store_id.
- **Other ownership evidence:** auth_user_id can be joined to store_members.auth_user_id → store_members.store_id

**Classification:** PARTIALLY SUPPORTED — auth_user_id → store_members.store_id provides ownership path, but only if the customer has a store_members row. Backfill not performed; all existing rows have store_id set to default store via backfill.

### 1.5 warehouses (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261128000004_store_settings.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| name | text | NOT NULL |
| code | text | NOT NULL, unique |
| is_default | boolean | NOT NULL, default false |
| is_active | boolean | NOT NULL, default true |
| address | jsonb | NOT NULL, default '{}' |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** NO — no creator column exists
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** NO — no created_by column exists
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no created_by column. All existing warehouses have store_id set to the default store via backfill, but this assumption is unverified.

### 1.6 store_members (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261128000004_store_settings.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| auth_user_id | uuid | unique |
| email | text | NOT NULL, unique |
| full_name | text | |
| role | text | DEFAULT 'viewer', check constraint |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** NO — uses auth_user_id instead
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** PARTIALLY — auth_user_id can be joined to platform profiles.id → workspace_members.workspace_id for studio workspace membership. But store_members.store_id is the store ownership.
- **Other ownership evidence:** auth_user_id links to auth.users; store_members defines the store membership directly

**Classification:** PARTIALLY SUPPORTED — store_members defines the store membership directly via store_id. After backfill, all rows have store_id = default store. This assumption is unverified.

### 1.7 inventory_movements (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261129000001_inventory_movements.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| product_id | uuid | REFERENCES public.products(id) ON DELETE SET NULL |
| warehouse_id | uuid | REFERENCES public.warehouses(id) ON DELETE SET NULL |
| type | text | NOT NULL |
| quantity_delta | integer | NOT NULL |
| quantity_after | integer | NOT NULL |
| reference_type | text | |
| reference_id | text | |
| notes | text | |
| created_by | uuid | |
| created_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** YES — exists as a plain uuid column (no FK constraint visible in migration)
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** PARTIALLY — created_by → profiles.id → workspace_members.workspace_id. But this maps to studio workspace, not necessarily commerce store.
- **Other ownership evidence:** product_id → products.store_id (after migration), warehouse_id → warehouses.store_id (after migration)

**Classification:** PARTIALLY SUPPORTED — store_id can be derived from product_id or warehouse_id relationships after migration. created_by maps to studio workspace, not commerce store.

### 1.8 payments (original + store_id added)

**Original:** `infrastructure/commerce/supabase/migrations/20261129000002_payments.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| order_id | uuid | REFERENCES public.orders(id) ON DELETE SET NULL |
| provider | text | NOT NULL, check constraint |
| provider_id | text | |
| amount_paise | integer | NOT NULL, check >= 0 |
| currency | text | NOT NULL, default 'INR' |
| status | text | DEFAULT 'pending' |
| raw_response | jsonb | NOT NULL, default '{}' |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

**Added by `20261201000001_add_store_id_to_tables.sql`:**
| Column | Type | Notes |
|--------|------|-------|
| store_id | uuid | REFERENCES public.stores(id) ON DELETE SET NULL |

- **`created_by` column:** NO — no creator column exists
- **`store_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** NO — no created_by column exists
- **Other ownership evidence:** order_id → orders.store_id (after migration)

**Classification:** PARTIALLY SUPPORTED — store_id can be derived from order_id → orders.store_id after migration. But the default-store backfill assumption is unverified.

---

## 2. Default-Store Backfill Analysis

**Migration:** `20261201000001_add_store_id_to_tables.sql` (lines 99-107)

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
| All existing commerce data belongs to one store | Migration backfills all rows to slug='store' | NO — cannot be verified from source code |
| The default store (slug='store') is the correct store for all existing data | Migration inserts default store with slug='store' | NO — cannot be verified from source code |
| Multiple stores did not exist before this migration | No evidence of prior multi-store data model | NO — cannot be verified from source code |

**Conclusion:** The default-store backfill assumption CANNOT be independently established from source code. All existing commerce records are assigned to the default store, but this may be incorrect if multiple stores existed before the migration.

---

## 3. Parent-Child Tenant Integrity Review

### 3.1 Relationship Review

| Parent Table | Child Table | FK Column | Both Have store_id? | Ownership Consistent? |
|-------------|-------------|-----------|---------------------|----------------------|
| orders | order_items | order_items.order_id → orders.id | Yes (after migration) | Schema-level: Yes |
| orders | payments | payments.order_id → orders.id | Yes (after migration) | Schema-level: Yes |
| products | inventory_movements | inventory_movements.product_id → products.id | Yes (after migration) | Schema-level: Yes |
| warehouses | inventory_movements | inventory_movements.warehouse_id → warehouses.id | Yes (after migration) | Schema-level: Yes |
| stores | store_members | store_members.store_id → stores.id | Yes (after migration) | Schema-level: Yes |

### 3.2 Integrity Risk Assessment

**Schema-level integrity is consistent** — all parent-child relationships share `store_id` columns after the migration.

**Data-level integrity depends on the default-store backfill being correct.** If the backfill incorrectly assigns a parent record to the wrong store, child records would inherit the same incorrect store_id, maintaining referential integrity but with incorrect tenant ownership.

### 3.3 Missing Constraints

No composite foreign keys exist (e.g., `(store_id, id)` composite FK on orders referenced by order_items). This means:

- An order_items row could reference an order from a different store if store_id values are inconsistent
- Database-level enforcement of "child belongs to same store as parent" is absent
- Application-level validation is the only protection

**No destructive schema changes recommended.** Adding composite FKs would require data migration and could break existing inconsistent data.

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

- **`created_by` column:** NO
- **`store_id` column:** YES — added by migration 20261203000001
- **Backfill:** NO — existing rows have store_id = NULL
- **RLS:** `20261203000002_commerce_app_settings_rls.sql` adds store-scoped policies requiring `store_id IS NOT NULL`

**Classification:** UNSUPPORTED — no created_by column, no backfill performed. Existing rows have store_id = NULL and are inaccessible via store-scoped RLS.

---

## 5. Unresolved Records Summary

| Database | Table | store_id/workspace_id Status | Ownership Evidence | Classification |
|----------|-------|-----------------------------|-------------------|----------------|
| Platform | clients | NULL (no backfill) | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| Platform | blog_posts | NULL (no backfill) | author_id → profiles → workspace_members | PARTIALLY SUPPORTED |
| Platform | support_tickets | NULL (no backfill) | client_id → clients.created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| Platform | project_templates | NULL (no backfill) | None — no creator column | UNSUPPORTED |
| Platform | invoices | NULL (no backfill) | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| Commerce | products | Default store (backfilled) | None — no created_by column | UNSUPPORTED |
| Commerce | orders | Default store (backfilled) | None — no created_by column | UNSUPPORTED |
| Commerce | store_customers | Default store (backfilled) | auth_user_id → store_members.store_id | PARTIALLY SUPPORTED |
| Commerce | warehouses | Default store (backfilled) | None — no created_by column | UNSUPPORTED |
| Commerce | store_members | Default store (backfilled) | Direct store_members.store_id | PARTIALLY SUPPORTED |
| Commerce | inventory_movements | Default store (backfilled) | created_by → profiles → workspace_members (studio) | PARTIALLY SUPPORTED |
| Commerce | payments | Default store (backfilled) | order_id → orders.store_id | PARTIALLY SUPPORTED |
| Commerce | app_settings | NULL (no backfill) | None — no created_by column | UNSUPPORTED |

---

## 6. Safe Manual Reconciliation Procedure

**Do NOT perform automated backfills.** The following procedure should be followed:

### Step 1: Audit existing records

```sql
-- Commerce: Count records by store_id
SELECT 'products' as table_name, store_id, count(*) FROM public.products GROUP BY store_id;
-- Repeat for orders, store_customers, warehouses, store_members, inventory_movements, payments

-- Platform: Count NULL workspace_id records
SELECT 'clients' as table_name, count(*) FROM public.clients WHERE workspace_id IS NULL
UNION ALL
SELECT 'blog_posts', count(*) FROM public.blog_posts WHERE workspace_id IS NULL;
-- Repeat for support_tickets, project_templates, invoices
```

### Step 2: Verify default-store assumption

For commerce, verify that all existing records legitimately belong to the default store (slug='store') by cross-referencing with business context.

### Step 3: Assign store_id/workspace_id individually

```sql
-- Example: Assign store_id to a single product with verified ownership
UPDATE public.products
SET store_id = 'verified-store-uuid'
WHERE id = 'specific-product-uuid'
  AND store_id IS NULL;
```

### Step 4: Verify RLS accessibility

Query the record as the appropriate store member to confirm RLS allows access.

### Step 5: Document all assignments

Maintain a mapping of record ID → assigned store_id/workspace_id for audit purposes.

---

## 6. Conclusion

- **No ownership mappings have been invented or backfilled** under this audit
- **Commerce default-store backfill** assumes all existing commerce data belongs to one store — this assumption CANNOT be independently established from source code
- **Platform records** have NULL workspace_id and require manual ownership assignment
- **Composite FKs are missing** for parent-child tenant integrity — application-level validation is the only protection

**Database-level verification:** NOT performed (no database access permitted).
