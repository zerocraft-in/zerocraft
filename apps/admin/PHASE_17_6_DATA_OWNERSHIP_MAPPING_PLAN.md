# ZEROCRAFT ADMIN — PHASE 17.6 DATA OWNERSHIP MAPPING PLAN

## Purpose

This document establishes a documented ownership mapping plan for existing database records that lack explicit workspace/store ownership. No backfills are performed under this plan. All assignments require manual review and verification against production data before execution.

---

## 1. Platform Database — NULL workspace_id Records

### 1.1 Tables Requiring Ownership Assignment

The following tables have `workspace_id` columns added by migration `20261201000001_add_workspace_id_to_tables.sql` but no backfill was performed:

| Table | Column | FK Reference | Existing Rows | Ownership Evidence Available |
|-------|--------|--------------|---------------|------------------------------|
| clients | workspace_id | public.workspaces(id) | Unknown | `created_by` → profiles.id → workspace_members.workspace_id |
| blog_posts | workspace_id | public.workspaces(id) | Unknown | `created_by` → profiles.id → workspace_members.workspace_id |
| support_tickets | workspace_id | public.workspaces(id) | Unknown | `created_by` → profiles.id → workspace_members.workspace_id |
| project_templates | workspace_id | public.workspaces(id) | Unknown | `created_by` → profiles.id → workspace_members.workspace_id |
| invoices | workspace_id | public.workspaces(id) | Unknown | `created_by` → profiles.id → workspace_members.workspace_id |

### 1.2 Ownership Resolution Strategy

For each platform table, the recommended ownership mapping is:

```
workspace_id = (
  SELECT wm.workspace_id
  FROM public.workspace_members wm
  WHERE wm.profile_id = <table>.created_by
  LIMIT 1
)
```

**This is NOT a recommended automatic backfill.** It is a documented strategy for manual review. The `LIMIT 1` without `ORDER BY` is non-deterministic for users with multiple workspace memberships. Each record must be individually reviewed.

### 1.3 Records Requiring Manual Review

| Scenario | Recommendation |
|----------|----------------|
| User is member of exactly one workspace | Assign that workspace_id |
| User is member of multiple workspaces | Manual review required — cannot auto-assign |
| User is not member of any workspace | Leave workspace_id = NULL; record is inaccessible via RLS until assigned |
| created_by is NULL or references deleted profile | Leave workspace_id = NULL; requires manual investigation |

### 1.4 Impact of NULL workspace_id

Under the corrected RLS policies (migration `20261204000002_platform_app_settings_rls_correction.sql`), rows with `workspace_id = NULL` are:

- **Not readable** by any workspace member via workspace-scoped SELECT policies
- **Not writable** by any workspace member via workspace-scoped ALL policies
- Effectively orphaned until workspace_id is explicitly assigned

---

## 2. Commerce Database — Default-Store Backfill Review

### 2.1 Tables Backfilled to Default Store

Migration `20261201000001_add_store_id_to_tables.sql` backfills ALL existing rows to the default store (slug='store'):

| Table | Backfill SQL | Assumption |
|-------|-------------|------------|
| products | `set store_id = (select id from stores where slug = 'store' limit 1) where store_id is null` | All products belong to one store |
| orders | Same pattern | All orders belong to one store |
| store_customers | Same pattern | All customers belong to one store |
| warehouses | Same pattern | All warehouses belong to one store |
| store_members | Same pattern | All store members belong to one store |
| inventory_movements | Same pattern | All movements belong to one store |
| payments | Same pattern | All payments belong to one store |

### 2.2 Single-Store Assessment

**Cannot be independently established from source code alone.** The backfill assumes all pre-existing commerce data belongs to a single store. This must be verified against production data before staging validation.

### 2.3 Commerce app_settings NULL store_id

Migration `20261203000001_add_store_id_to_commerce_app_settings.sql` adds `store_id` to commerce `app_settings` with NO backfill. Existing rows have `store_id = NULL` and are inaccessible via store-scoped RLS policies.

---

## 3. Parent-Child Ownership Integrity Review

### 3.1 Relationship Review

| Parent Table | Child Table | FK Column | Ownership Consistent? |
|-------------|-------------|-----------|----------------------|
| orders | order_items | order_items.order_id → orders.id | Yes (both have store_id) |
| orders | payments | payments.order_id → orders.id | Yes (both have store_id) |
| products | inventory_movements | inventory_movements.product_id → products.id | Yes (both have store_id) |
| warehouses | inventory_movements | inventory_movements.warehouse_id → warehouses.id | Yes (both have store_id) |
| stores | store_members | store_members.store_id → stores.id | Yes (both have store_id) |

### 3.2 Integrity Risk Assessment

**Schema-level integrity is consistent** — all parent-child relationships share `store_id` columns. However, **data-level integrity depends on the default-store backfill being correct**. If the backfill incorrectly assigns a parent record to the wrong store, child records would inherit the same incorrect store_id, maintaining referential integrity but with incorrect tenant ownership.

### 3.3 Missing Constraints

No composite foreign keys exist (e.g., `(store_id, id)` composite FK on orders referenced by order_items). This means:

- An order_items row could reference an order from a different store if store_id values are inconsistent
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
SELECT 'clients' as table_name, count(*) as null_workspace_id_count FROM public.clients WHERE workspace_id IS NULL
UNION ALL
SELECT 'blog_posts', count(*) FROM public.blog_posts WHERE workspace_id IS NULL
UNION ALL
SELECT 'support_tickets', count(*) FROM public.support_tickets WHERE workspace_id IS NULL
UNION ALL
SELECT 'project_templates', count(*) FROM public.project_templates WHERE workspace_id IS NULL
UNION ALL
SELECT 'invoices', count(*) FROM public.invoices WHERE workspace_id IS NULL;

-- Commerce: Count records by store_id
SELECT 'products' as table_name, store_id, count(*) FROM public.products GROUP BY store_id;
-- Repeat for orders, store_customers, warehouses, store_members, inventory_movements, payments
```

**Step 2: Identify ownership evidence for each record**

For platform records, check `created_by` → `profiles.id` → `workspace_members.workspace_id`. For records where the creator has multiple workspace memberships, flag for manual review.

**Step 3: Assign workspace_id/store_id individually**

Do NOT use automated `UPDATE ... SET ... = (SELECT ... LIMIT 1)` without `ORDER BY`. Instead:

```sql
-- Example: Assign workspace_id to a single blog post with verified ownership
UPDATE public.blog_posts
SET workspace_id = 'verified-workspace-uuid'
WHERE id = 'specific-blog-post-uuid'
  AND workspace_id IS NULL;
```

**Step 4: Verify RLS accessibility after assignment**

After assigning ownership, verify that the record is accessible via RLS by querying as the appropriate workspace member.

**Step 5: Document all assignments**

Maintain a mapping of record ID → assigned workspace/store for audit purposes.

---

## 5. Migration Application Order

All migrations must be applied in chronological order:

### Platform (21 migrations):

1. `20261127000001_profiles.sql`
2. `20261127000002_clients.sql`
3. `20261127000003_blog_posts.sql`
4. `20261127000004_support_tickets.sql`
5. `20261127000005_project_templates.sql`
6. `20261127000006_invoices.sql`
7. `20261128000007_app_settings.sql`
8. `20261128000008_account_security.sql`
9. `20261128000009_account_status.sql`
10. `20261128000010_settings_policies.sql`
11. `20261128000011_first_user_owner.sql`
12. `20261128000012_profile_role_helper.sql`
13. `20261129000001_workspaces.sql`
14. `20261129000002_workspace_members.sql`
15. `20261129000003_audit_logs.sql`
16. `20261129000004_notifications.sql`
17. `20261129000005_media.sql`
18. `20261130000001_workspace_scoped_rls.sql`
19. `20261201000001_add_workspace_id_to_tables.sql`
20. `20261201000002_platform_rls_policies.sql`
21. `20261202000001_app_settings_workspace_id.sql`
22. `20261203000004_audit_log_null_workspace_visibility.sql` (NEW)
23. `20261204000001_studio_atomic_last_owner_protection.sql` (NEW)
24. `20261204000002_platform_app_settings_rls_correction.sql` (NEW)

### Commerce (20 migrations):

1. `20261127000001_products.sql`
2. `20261127000002_orders.sql`
3. `20261127000003_customers.sql`
4. `20261128000004_store_settings.sql`
5. `20261129000001_inventory_movements.sql`
6. `20261129000002_payments.sql`
7. `20261130000001_workspace_scoped_rls.sql`
8. `20261201000001_add_store_id_to_tables.sql`
9. `20261201000002_commerce_rls_policies.sql`
10. `20261202000001_store_members_security.sql`
11. `20261202000001_store_members_security.sql` (applied as part of commerce sequence)
12. `20261203000001_add_store_id_to_commerce_app_settings.sql` (NEW)
13. `20261203000002_commerce_app_settings_rls.sql` (NEW)
14. `20261203000003_atomic_last_owner_protection.sql` (NEW)
15. `20261204000003_store_members_rls_limit1_removal.sql` (NEW)

---

## 6. Rollback Strategy

**No migration rollback scripts exist.** All migrations are forward-only. In case of issues:

1. Restore staging database from pre-migration backup
2. Re-apply migrations after fixing issues
3. Do NOT attempt to reverse individual migrations

---

## 7. Staging Prerequisites

| Prerequisite | Status |
|-------------|--------|
| Staging Supabase credentials provided | PENDING |
| Staging database backup taken | PENDING |
| Migration plan reviewed | COMPLETE (this document) |
| Existing-data ownership mapping reviewed | COMPLETE (this document) |
| Staging-only credentials configured | PENDING |
| RLS and cross-tenant test plan defined | COMPLETE (test files created) |
| Rollback strategy documented | COMPLETE (this document) |
| Explicit human approval obtained | PENDING |

**Do not apply migrations or connect to any database without explicit staging approval.**
