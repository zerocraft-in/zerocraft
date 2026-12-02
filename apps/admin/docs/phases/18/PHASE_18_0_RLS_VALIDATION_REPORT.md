# ZEROCRAFT ADMIN — PHASE 18.0 RLS VALIDATION REPORT

## Executive Summary

No PostgreSQL RLS validation tests were executed. No database connection was made. All RLS security claims in this report are based on static source inspection of migration files and application code only.

## 1. RLS Validation Status

| Test Category | Status | Reason |
|--------------|--------|--------|
| Platform workspace-scoped RLS | NOT TESTED | No database access |
| Commerce store-scoped RLS | NOT TESTED | No database access |
| Notification preference RLS | NOT TESTED | No database access |
| Cross-store/cross-workspace access prevention | NOT TESTED | No database access |
| Concurrent last-owner protection | NOT TESTED | No database access |
| Service-role bypass verification | NOT TESTED | No database access |

## 2. Prepared RLS Test Plan

The following tests are prepared for execution against staging once database access is authorized:

### 2.1 Platform — Workspace-Scoped RLS

| Test | Expected Result | Status |
|------|----------------|--------|
| Workspace A member reads Workspace A settings | ALLOWED | NOT TESTED |
| Workspace A member reads Workspace B settings | DENIED | NOT TESTED |
| Workspace A member writes Workspace A settings (owner) | ALLOWED | NOT TESTED |
| Workspace A member writes Workspace A settings (staff) | DENIED | NOT TESTED |
| Workspace A member reads Workspace B blog posts | DENIED | NOT TESTED |
| Workspace A member writes Workspace B blog posts | DENIED | NOT TESTED |
| User reads own notification preferences | ALLOWED | NOT TESTED |
| User reads another user's notification preferences | DENIED | NOT TESTED |
| User inserts own notification preferences | ALLOWED | NOT TESTED |
| User inserts another user's notification preferences | DENIED | NOT TESTED |
| NULL-workspace audit record visible to workspace member | DENIED | NOT TESTED |
| NULL-workspace audit record visible to actor | ALLOWED | NOT TESTED |

### 2.2 Commerce — Store-Scoped RLS

| Test | Expected Result | Status |
|------|----------------|--------|
| Store A member reads Store A products | ALLOWED | NOT TESTED |
| Store A member reads Store B products | DENIED | NOT TESTED |
| Store A member reads Store B orders | DENIED | NOT TESTED |
| Store A member reads Store B customers | DENIED | NOT TESTED |
| Store A member reads Store B warehouses | DENIED | NOT TESTED |
| Store A member reads Store B inventory movements | DENIED | NOT TESTED |
| Store A member reads Store B payments | DENIED | NOT TESTED |
| Store A member reads Store B app_settings | DENIED | NOT TESTED |
| Member with multiple store memberships accesses Store B through Store A session | DENIED | NOT TESTED |

### 2.3 Session-Scoped Client vs Service-Role Client

| Test | Expected Result | Status |
|------|----------------|--------|
| Session-scoped client reads workspace-scoped settings | ALLOWED (if member) | NOT TESTED |
| Service-role client reads any settings | ALLOWED (bypasses RLS) | NOT TESTED |
| Session-scoped client writes commerce settings | ALLOWED (if store member) | NOT TESTED |
| Service-role client writes commerce settings | ALLOWED (bypasses RLS) | NOT TESTED |

**Important:** Service-role access bypasses RLS entirely. Tests using service-role clients do NOT validate RLS enforcement.

### 2.4 Concurrency Tests (Last-Owner Protection)

| Test | Expected Result | Status |
|------|----------------|--------|
| Two concurrent demotions of last studio owner | Only one succeeds | NOT TESTED |
| Two concurrent removals of last store owner | Only one succeeds | NOT TESTED |
| Concurrent last-owner removal and role demotion | Only one succeeds | NOT TESTED |

**Note:** Concurrency tests require actual PostgreSQL with advisory lock support. Mocked tests cannot verify this.

---

## 3. RLS Policy Inventory (Source-Level)

### 3.1 Platform app_settings

| Policy | Operation | Condition | Source File |
|--------|-----------|-----------|-------------|
| Workspace members can read workspace app settings | SELECT | `workspace_id IS NOT NULL` AND workspace membership | `20261204000002_platform_app_settings_rls_correction.sql` |
| Workspace admins can manage workspace app settings | ALL | `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = split_part(key, '.', 1)` | `20261204000002_platform_app_settings_rls_correction.sql` |
| Users can read their own notification preferences | SELECT | `key LIKE 'account.notifications.%'` AND `key = 'account.notifications.' || auth.uid()::text` | `20261204000002_platform_app_settings_rls_correction.sql` |
| Users add their own notification preferences | INSERT | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` | `20261204000002_platform_app_settings_rls_correction.sql` |
| Users update their own notification preferences | UPDATE | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` | `20261204000002_platform_app_settings_rls_correction.sql` |

### 3.2 Commerce app_settings

| Policy | Operation | Condition | Source File |
|--------|-----------|-----------|-------------|
| Store members can read store app settings | SELECT | `store_id IS NOT NULL` AND store membership | `20261203000002_commerce_app_settings_rls.sql` |
| Store owners/admins can manage store app settings | ALL | `store_id IS NOT NULL` AND owner/admin AND store membership | `20261203000002_commerce_app_settings_rls.sql` |

### 3.3 Commerce store_members

| Policy | Operation | Condition | Source File |
|--------|-----------|-----------|-------------|
| Store members can view store members | SELECT | `store_id IS NOT NULL` AND same-store membership via EXISTS | `20261204000003_store_members_rls_limit1_removal.sql` |
| Store owners/admins can manage store members | ALL | `store_id IS NOT NULL` AND owner/admin AND same-store membership via EXISTS | `20261204000003_store_members_rls_limit1_removal.sql` |

---

## 4. Read-Only SQL Audit Script

The following SQL is prepared for execution against staging once database access is authorized. All statements are SELECT-only. No DDL or DML.

```sql
-- ============================================================================
# ZEROCRAFT ADMIN — PHASE 18.0 READ-ONLY SQL AUDIT
# ============================================================================
# All statements are SELECT-only. No DDL, DML, or GRANT/REVOKE.
# Run each statement individually. Record results for the audit report.
# ============================================================================

-- 1. Count records per store_id in commerce tables
SELECT 'products' as table_name, store_id, count(*) FROM public.products GROUP BY store_id;
SELECT 'orders' as table_name, store_id, count(*) FROM public.orders GROUP BY store_id;
SELECT 'store_customers' as table_name, store_id, count(*) FROM public.store_customers GROUP BY store_id;
SELECT 'warehouses' as table_name, store_id, count(*) FROM public.warehouses GROUP BY store_id;
SELECT 'store_members' as table_name, store_id, count(*) FROM public.store_members GROUP BY store_id;
SELECT 'inventory_movements' as table_name, store_id, count(*) FROM public.inventory_movements GROUP BY store_id;
SELECT 'payments' as table_name, store_id, count(*) FROM public.payments GROUP BY store_id;
SELECT 'app_settings' as table_name, store_id, count(*) FROM public.app_settings GROUP BY store_id;

-- 2. Count NULL workspace_id records in platform tables
SELECT 'clients' as table_name, count(*) as null_workspace_id_count FROM public.clients WHERE workspace_id IS NULL;
SELECT 'blog_posts' as table_name, count(*) FROM public.blog_posts WHERE workspace_id IS NULL;
SELECT 'support_tickets' as table_name, count(*) FROM public.support_tickets WHERE workspace_id IS NULL;
SELECT 'project_templates' as table_name, count(*) FROM public.project_templates WHERE workspace_id IS NULL;
SELECT 'invoices' as table_name, count(*) FROM public.invoices WHERE workspace_id IS NULL;

-- 3. Verify store_members ownership consistency
SELECT sm.id, sm.store_id, sm.auth_user_id, s.slug as store_slug
FROM public.store_members sm
LEFT JOIN public.stores s ON sm.store_id = s.id
ORDER BY sm.store_id, sm.auth_user_id;

-- 4. Verify products ownership consistency
SELECT p.id, p.store_id, s.slug as store_slug
FROM public.products p
LEFT JOIN public.stores s ON p.store_id = s.id
ORDER BY p.store_id;

-- 5. Verify orders ownership consistency
SELECT o.id, o.store_id, s.slug as store_slug
FROM public.orders o
LEFT JOIN public.stores s ON o.store_id = s.id
ORDER BY o.store_id;

-- 6. Check for parent-child store_id mismatches
-- Orders vs Order Items
SELECT oi.id, oi.order_id, oi.store_id as item_store_id, o.store_id as order_store_id
FROM public.order_items oi
JOIN public.orders o ON oi.order_id = o.id
WHERE oi.store_id IS DISTINCT FROM o.store_id;

-- Products vs Inventory Movements
SELECT im.id, im.product_id, im.store_id as movement_store_id, p.store_id as product_store_id
FROM public.inventory_movements im
JOIN public.products p ON im.product_id = p.id
WHERE im.store_id IS DISTINCT FROM p.store_id;

-- Warehouses vs Inventory Movements
SELECT im.id, im.warehouse_id, im.store_id as movement_store_id, w.store_id as warehouse_store_id
FROM public.inventory_movements im
JOIN public.warehouses w ON im.warehouse_id = w.id
WHERE im.store_id IS DISTINCT FROM w.store_id;

-- 7. Migration history
SELECT * FROM public.schema_migrations ORDER BY version;
-- Note: Table name may vary. Check pg_migrations or equivalent.

-- 8. List all tables in commerce schema
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- 9. List all tables in platform schema
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- ============================================================================
# END OF READ-ONLY SQL AUDIT
# ============================================================================
```

---

## 5. Migration History Verification (Read-Only)

The following queries can be used to inspect migration history once database access is authorized:

```sql
-- Check Supabase migration history (table name may vary)
SELECT * FROM public.schema_migrations ORDER BY version;

-- Or check Supabase's internal migration tracking
SELECT * FROM supabase.migrations ORDER BY created_at;
```

**Note:** Table names for migration tracking may vary by Supabase project configuration. Verify the correct table name before executing.

---

## 6. Read-Only Test Execution Rules

1. Use dedicated read-only credentials
2. Set a short statement timeout
3. Verify connection is to the approved staging project before querying
4. Prefer SELECT-only statements and catalog inspection
5. Do not run any statement with side effects
6. Do not invoke application actions that might mutate data
7. Stop immediately if read-only access cannot be guaranteed

---

## 7. Conclusion

**RLS validation status: NOT TESTED**

All RLS policies have been reviewed at the source level. Actual PostgreSQL RLS behavior cannot be verified without database access. The prepared SQL audit script and test plan are ready for execution once staging access is authorized.
