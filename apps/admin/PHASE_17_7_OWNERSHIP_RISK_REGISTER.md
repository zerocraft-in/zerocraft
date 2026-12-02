# ZEROCRAFT ADMIN — PHASE 17.7 OWNERSHIP RISK REGISTER

## Executive Summary

This document establishes a documented ownership mapping plan for existing database records that lack explicit workspace/store ownership. No backfills are performed under this plan. All assignments require manual review and verification against production data before execution.

**Overall Status:** BLOCKED — OWNERSHIP MAPPING

Actual record ownership remains unknown for the majority of existing records. No ownership mappings have been invented or backfilled.

---

## 1. Platform Database — NULL workspace_id Records

### 1.1 Tables with workspace_id Column (No Backfill)

Migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` columns but does NOT backfill them. Existing rows have `workspace_id = NULL`:

| Table | Column | FK Reference | Migration | RLS Impact |
|-------|--------|--------------|-----------|------------|
| clients | workspace_id | public.workspaces(id) | `20261201000001` | Inaccessible via workspace-scoped RLS |
| blog_posts | workspace_id | public.workspaces(id) | `20261201000001` | Inaccessible via workspace-scoped RLS |
| support_tickets | workspace_id | public.workspaces(id) | `20261201000001` | Inaccessible via workspace-scoped RLS |
| project_templates | workspace_id | public.workspaces(id) | `20261201000001` | Inaccessible via workspace-scoped RLS |
| invoices | workspace_id | public.workspaces(id) | `20261201000001` | Inaccessible via workspace-scoped RLS |

### 1.2 Ownership Evidence Available in Source/Schema

For each table, the potential ownership resolution path is:

```
workspace_id = (
  SELECT wm.workspace_id
  FROM public.workspace_members wm
  WHERE wm.profile_id = <table>.created_by
  [AND <additional constraints>]
)
```

| Table | `created_by` Column? | Alternative Evidence | Reliable Mapping? |
|-------|---------------------|---------------------|-------------------|
| clients | Unknown (schema not inspected) | None identified | NO — requires manual review |
| blog_posts | Unknown | None identified | NO — requires manual review |
| support_tickets | Unknown | None identified | NO — requires manual review |
| project_templates | Unknown | None identified | NO — requires manual review |
| invoices | Unknown | None identified | NO — requires manual review |

**Critical:** The schema for these tables was not fully inspected in this audit. The existence of a `created_by` column is assumed but not verified. Each table's schema must be inspected before any ownership assignment can be attempted.

### 1.3 Records Requiring Manual Review

| Scenario | Recommendation |
|----------|----------------|
| User is member of exactly one workspace | Assign that workspace_id |
| User is member of multiple workspaces | Manual review required — cannot auto-assign with `LIMIT 1` |
| User is not member of any workspace | Leave `workspace_id = NULL`; record is inaccessible via RLS until assigned |
| `created_by` is NULL or references deleted profile | Leave `workspace_id = NULL`; requires manual investigation |

### 1.4 Impact of NULL workspace_id

Under the corrected RLS policies (migration `20261204000002_platform_app_settings_rls_correction.sql`), rows with `workspace_id = NULL` are:

- **Not readable** by any workspace member via workspace-scoped SELECT policies
- **Not writable** by any workspace member via workspace-scoped ALL policies
- **Effectively orphaned** until `workspace_id` is explicitly assigned

---

## 2. Commerce Database — Default-Store Backfill Review

### 2.1 Tables Backfilled to Default Store

Migration `20261201000001_add_store_id_to_tables.sql` backfills ALL existing rows to the default store (slug='store'):

| Table | Backfill SQL | Assumption | Verified? |
|-------|-------------|------------|-----------|
| products | `set store_id = (select id from stores where slug = 'store' limit 1) where store_id is null` | All products belong to one store | NO |
| orders | Same pattern | All orders belong to one store | NO |
| store_customers | Same pattern | All customers belong to one store | NO |
| warehouses | Same pattern | All warehouses belong to one store | NO |
| store_members | Same pattern | All store members belong to one store | NO |
| inventory_movements | Same pattern | All movements belong to one store | NO |
| payments | Same pattern | All payments belong to one store | NO |

### 2.2 Single-Store Assessment

**Cannot be independently established from source code alone.** The backfill assumes all pre-existing commerce data belongs to a single store. This must be verified against production data before staging validation.

### 2.3 Commerce app_settings NULL store_id

Migration `20261203000001_add_store_id_to_commerce_app_settings.sql` adds `store_id` to commerce `app_settings` with NO backfill. Existing rows have `store_id = NULL` and are inaccessible via store-scoped RLS policies.

---

## 3. Parent-Child Ownership Integrity Review

### 3.1 Relationship Review

| Parent Table | Child Table | FK Column | Ownership Consistent? | Composite FK? |
|-------------|-------------|-----------|----------------------|---------------|
| orders | order_items | order_items.order_id → orders.id | Schema-level: Yes | No |
| orders | payments | payments.order_id → orders.id | Schema-level: Yes | No |
| products | inventory_movements | inventory_movements.product_id → products.id | Schema-level: Yes | No |
| warehouses | inventory_movements | inventory_movements.warehouse_id → warehouses.id | Schema-level: Yes | No |
| stores | store_members | store_members.store_id → stores.id | Schema-level: Yes | No |

### 3.2 Integrity Risk Assessment

**Schema-level integrity is consistent** — all parent-child relationships share `store_id` columns. However, **data-level integrity depends on the default-store backfill being correct**. If the backfill incorrectly assigns a parent record to the wrong store, child records would inherit the same incorrect store_id, maintaining referential integrity but with incorrect tenant ownership.

### 3.3 Missing Constraints

No composite foreign keys exist (e.g., `(store_id, id)` composite FK on orders referenced by order_items). This means:

- An order_items row could reference an order from a different store if `store_id` values are inconsistent
- Database-level enforcement of "child belongs to same store as parent" is absent
- Application-level validation is the only protection

**No destructive schema changes recommended.** Adding composite FKs would require data migration and could break existing inconsistent data.

---

## 4. Unresolved Records and Safe Manual Reconciliation Procedure

### 4.1 Records Remaining Unresolved After Migrations

| Category | Tables | Reason |
|----------|--------|--------|
| Platform records with NULL workspace_id | clients, blog_posts, support_tickets, project_templates, invoices | No backfill performed; ownership evidence must be manually verified |
| Commerce app_settings with NULL store_id | app_settings | No backfill performed; store-scoped RLS makes these inaccessible |
| Commerce records assigned to default store | All commerce tables | Backfill assumption unverified; may be incorrect for multi-store data |

### 4.2 Safe Manual Reconciliation Procedure

**Step 1: Audit existing data ownership**

```sql
-- Platform: Count records with NULL workspace_id per table
SELECT 'clients' as table_name, count(*) as null_workspace_id_count 
FROM public.clients WHERE workspace_id IS NULL
UNION ALL
SELECT 'blog_posts', count(*) FROM public.blog_posts WHERE workspace_id IS NULL
UNION ALL
SELECT 'support_tickets', count(*) FROM public.support_tickets WHERE workspace_id IS NULL
UNION ALL
SELECT 'project_templates', count(*) FROM public.project_templates WHERE workspace_id IS NULL
UNION ALL
SELECT 'invoices', count(*) FROM public.invoices WHERE workspace_id IS NULL;

-- Commerce: Count records by store_id
SELECT 'products' as table_name, store_id, count(*) 
FROM public.products GROUP BY store_id;
-- Repeat for orders, store_customers, warehouses, store_members, inventory_movements, payments
```

**Step 2: Identify ownership evidence for each record**

For platform records, check `created_by` → `profiles.id` → `workspace_members.workspace_id`. For records where the creator has multiple workspace memberships, flag for manual review.

**Step 3: Assign workspace_id/store_id individually**

Do NOT use automated `UPDATE ... SET ... = (SELECT ... LIMIT 1)` without `ORDER BY`. Instead:

```sql
-- Example: Assign workspace_id to a single record with verified ownership
UPDATE public.clients
SET workspace_id = 'verified-workspace-uuid'
WHERE id = 'specific-client-uuid'
  AND workspace_id IS NULL;
```

**Step 4: Verify RLS accessibility after assignment**

After assigning ownership, verify that the record is accessible via RLS by querying as the appropriate workspace member.

**Step 5: Document all assignments**

Maintain a mapping of record ID → assigned workspace/store for audit purposes.

---

## 5. Migration Application Order

All migrations must be applied in chronological order (38 total: 24 platform + 14 commerce).

**Critical:** The order matters because later migrations depend on earlier ones (e.g., `20261204000002_platform_app_settings_rls_correction.sql` depends on `20261202000001_app_settings_workspace_id.sql`).

---

## 6. Rollback Strategy

**No migration rollback scripts exist.** All migrations are forward-only. In case of issues:

1. Restore staging database from pre-migration backup
2. Re-apply migrations after fixing issues
3. Do NOT attempt to reverse individual migrations

---

## 7. Ownership Risk Register Summary

| Risk ID | Risk | Severity | Location | Status |
|---------|------|----------|----------|--------|
| OR-01 | Platform `workspace_id` columns not backfilled (5 tables) | High | `20261201000001_add_workspace_id_to_tables.sql` | UNRESOLVED |
| OR-02 | Commerce default-store backfill assumes single-store ownership | Medium | `20261201000001_add_store_id_to_tables.sql` | UNRESOLVED |
| OR-03 | Commerce `app_settings` rows have NULL `store_id` | Low | `20261203000001_add_store_id_to_commerce_app_settings.sql` | UNRESOLVED |
| OR-04 | Missing composite FKs for parent-child tenant integrity | Low | Schema design | UNRESOLVED |
| OR-05 | `created_by` column existence unverified for platform tables | High | Schema inspection not performed | REQUIRES MANUAL REVIEW |

**Database-level verification:** NOT performed (no database access permitted per safety rules).

**Do not apply migrations or connect to any database without explicit staging approval.**
