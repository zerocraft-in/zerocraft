# ZEROCRAFT ADMIN — PHASE 18.1 COMMERCE OWNERSHIP DECISION

## Executive Summary

Migration `20261201000001_add_store_id_to_tables.sql` backfilled ALL existing commerce rows to the default store (slug='store'). This single-store assumption CANNOT be independently established from source code. Every commerce table record with store_id requires manual review to verify correct ownership.

## 1. Table-by-Table Ownership Analysis

### 2.1 stores (REFERENCE TABLE — No Decision Required)

| Property | Value |
|----------|-------|
| store_id column | YES (PK) |
| Default store inserted | YES (slug='store', name='Zerocraft Store') |
| Classification | REFERENCE TABLE |

**Decision:** None required. The `stores` table defines the store ownership root. The default store was inserted by the migration itself.

---

### 2.2 products

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | NO |
| Current state | All rows set to default store via backfill |
| Ownership evidence | None |
| Classification | UNSUPPORTED |

**Decision required:** Every product row requires manual review to determine which store it belongs to. No ownership evidence exists in the schema.

---

### 2.3 orders

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | NO |
| Current state | All rows set to default store via backfill |
| Ownership evidence | None |
| Classification | UNSUPPORTED |

**Decision required:** Every order row requires manual review. No ownership evidence exists in the schema.

---

### 2.4 store_customers

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | NO — uses auth_user_id |
| Current state | All rows set to default store via backfill |
| Ownership evidence | auth_user_id → store_members.store_id |
| Classification | PARTIALLY SUPPORTED |

**Decision required:** For each store_customer record, verify which store the `auth_user_id` belongs to via `store_members.auth_user_id → store_members.store_id`. If the auth_user_id does not have a store_members row, manual review is required.

---

### 2.5 warehouses

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | NO |
| Current state | All rows set to default store via backfill |
| Ownership evidence | None |
| Classification | UNSUPPORTED |

**Decision required:** Every warehouse row requires manual review. No ownership evidence exists in the schema.

---

### 2.6 store_members

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | NO — uses auth_user_id |
| Current state | All rows set to default store via backfill |
| Ownership evidence | Direct store_members.store_id column defines membership |
| Classification | PARTIALLY SUPPORTED |

**Decision required:** The store_members table defines store membership directly via store_id. However, the backfill assumption (all members belong to default store) is unverified. Manual review required for each row.

---

### 2.7 inventory_movements

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | YES — plain uuid (no FK constraint) |
| Current state | All rows set to default store via backfill |
| Ownership evidence | created_by → profiles.id → workspace_members.workspace_id (studio); product_id → products.store_id; warehouse_id → warehouses.store_id |
| Classification | PARTIALLY SUPPORTED |

**Decision required:** For each inventory movement, store_id can be derived from product_id or warehouse_id relationships after migration. created_by maps to studio workspace, not commerce store. Manual review required to verify correct store assignment.

---

### 2.8 payments

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261201000001) |
| created_by column | NO |
| Current state | All rows set to default store via backfill |
| Ownership evidence | order_id → orders.store_id |
| Classification | PARTIALLY SUPPORTED |

**Decision required:** For each payment, store_id can be derived from order_id → orders.store_id after migration. Manual review required to verify correct store assignment.

---

### 2.9 commerce app_settings

| Property | Value |
|----------|-------|
| store_id column | YES (added by 20261203000001) |
| created_by column | NO |
| Current state | All rows have store_id = NULL |
| Ownership evidence | None |
| Classification | UNSUPPORTED |

**Decision required:** Every commerce app_settings row requires manual review to determine which store it belongs to.

---

## 2. Commerce Default-Store Backfill Analysis

**Migration:** `20261201000001_add_store_id_to_tables.sql` (lines 99-107)

All existing commerce rows were backfilled to the default store (slug='store'):

```sql
update public.products set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.orders set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.store_customers set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.warehouses set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.store_members set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.inventory_movements set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
update public.payments set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
```

### Backfill Assumptions (UNVERIFIED)

| Assumption | Evidence | Verified? |
|------------|----------|-----------|
| All existing commerce data belongs to one store | Migration backfills all rows to slug='store' | NO |
| The default store (slug='store') is correct for all existing data | Migration inserts default store with slug='store' | NO |
| Multiple stores did not exist before this migration | No evidence of prior multi-store data model | NO |

**Conclusion:** The default-store backfill assumption CANNOT be independently established from source code. All existing commerce records are assigned to the default store, but this may be incorrect if multiple stores existed before the migration.

---

## 3. Parent-Child Ownership Integrity Review

### 3.1 Relationship Review

| Parent Table | Child Table | FK Column | Both Have store_id? | Schema-Level Consistent? |
|-------------|-------------|-----------|---------------------|--------------------------|
| orders | order_items | order_items.order_id → orders.id | Yes | Yes |
| orders | payments | payments.order_id → orders.id | Yes | Yes |
| products | inventory_movements | inventory_movements.product_id → products.id | Yes | Yes |
| warehouses | inventory_movements | inventory_movements.warehouse_id → warehouses.id | Yes | Yes |
| stores | store_members | store_members.store_id → stores.id | Yes | Yes |

### 3.2 Integrity Risk Assessment

**Schema-level integrity is consistent** — all parent-child relationships share store_id columns after migration.

**Data-level integrity depends on the default-store backfill being correct.** If the backfill incorrectly assigns a parent record to the wrong store, child records inherit the same incorrect store_id, maintaining referential integrity but with incorrect tenant ownership.

### 3.3 Missing Constraints

No composite foreign keys exist (e.g., `(store_id, id)` composite FK on orders referenced by order_items). This means:

- An order_items row could reference an order from a different store if store_id values are inconsistent
- Database-level enforcement of "child belongs to same store as parent" is absent
- Application-level validation is the only protection

**No destructive schema changes recommended.** Adding composite FKs would require data migration and could break existing inconsistent data.

---

## 4. Commerce app_settings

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

### Settings Key Classification

| Settings Key | Store-Specific? | Sensitive? |
|-------------|-----------------|------------|
| store.general | Yes | No |
| store.inventory | Yes | No |
| store.payments | Yes | No (payment method configuration text only) |
| store.shipping | Yes | No |
| store.integrations | Yes | Contains key IDs (publishable keys, not secret keys) |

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

## 6. Commerce Ownership Decision Register (Template — To Be Populated During Manual Review)

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status |
|----------|-------|-----------|-----------------|----------------|----------|------------|----------|---------------|
| Commerce | products | | Default store | | | | | |
| Commerce | orders | | Default store | | | | | |
| Commerce | store_customers | | Default store | | | | | |
| Commerce | warehouses | | Default store | | | | | |
| Commerce | store_members | | Default store | | | | | |
| Commerce | inventory_movements | | Default store | | | | | |
| Commerce | payments | | Default store | | | | | |
| Commerce | app_settings | | NULL | | | | | |

**Status:** All records are PENDING manual review. No decisions have been made.

---

## 7. Rules That Must Be Followed

1. **No automated backfills** — Every store_id assignment requires manual review.
2. **No `LIMIT 1` without `ORDER BY`** — Cannot arbitrarily select one of a user's multiple store memberships.
3. **No invented ownership** — If no evidence exists, the record remains NULL and requires manual review.
4. **Default-store backfill is unverified** — All commerce records currently have store_id set to default store, but this assumption cannot be verified from source code.

---

## 8. Approval Status

| Table | Records Requiring Review | Decisions Made | Decisions Pending |
|-------|-------------------------|----------------|-------------------|
| products | All rows | 0 | All |
| orders | All rows | 0 | All |
| store_customers | All rows | 0 | All |
| warehouses | All rows | 0 | All |
| store_members | All rows | 0 | All |
| inventory_movements | All rows | 0 | All |
| payments | All rows | 0 | All |
| app_settings | All rows | 0 | All |

**Status:** BLOCKED — All ownership decisions require manual review. No approvals have been granted.
