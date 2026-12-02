# ZEROCRAFT ADMIN — PHASE_18_0 READ-ONLY SQL AUDIT

## Purpose

This file contains SELECT-only SQL queries for auditing database ownership and RLS configuration. All statements are read-only. No DDL, DML, or GRANT/REVOKE statements are included.

## Usage

Run each statement individually against the staging database after:
1. Staging identity has been verified
2. Read-only credentials have been configured
3. Explicit approval has been obtained

## 1. Platform — NULL workspace_id Audit

```sql
-- Count NULL workspace_id records per platform table
SELECT 'clients' as table_name, count(*) as null_workspace_id_count
FROM public.clients WHERE workspace_id IS NULL
UNION ALL
SELECT 'blog_posts', count(*)
FROM public.blog_posts WHERE workspace_id IS NULL
UNION ALL
SELECT 'support_tickets', count(*)
FROM public.support_tickets WHERE workspace_id IS NULL
UNION ALL
SELECT 'project_templates', count(*)
FROM public.project_templates WHERE workspace_id IS NULL
UNION ALL
SELECT 'invoices', count(*)
FROM public.invoices WHERE workspace_id IS NULL;
```

## 2. Commerce — store_id Distribution

```sql
-- Count records per store_id per commerce table
SELECT 'products' as table_name, store_id, count(*)
FROM public.products GROUP BY store_id;
SELECT 'orders' as table_name, store_id, count(*)
FROM public.orders GROUP BY store_id;
SELECT 'store_customers' as table_name, store_id, count(*)
FROM public.store_customers GROUP BY store_id;
SELECT 'warehouses' as table_name, store_id, count(*)
FROM public.warehouses GROUP BY store_id;
SELECT 'store_members' as table_name, store_id, count(*)
FROM public.store_members GROUP BY store_id;
SELECT 'inventory_movements' as table_name, store_id, count(*)
FROM public.inventory_movements GROUP BY store_id;
SELECT 'payments' as table_name, store_id, count(*)
FROM public.payments GROUP BY store_id;
SELECT 'app_settings' as table_name, store_id, count(*)
FROM public.app_settings GROUP BY store_id;
```

## 3. Parent-Child store_id Consistency Checks

```sql
-- Orders vs Order Items: check for store_id mismatches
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
```

## 4. Platform — Ownership Evidence by created_by/author_id

```sql
-- Clients with created_by but NULL workspace_id
SELECT c.id, c.created_by, p.email as creator_email
FROM public.clients c
LEFT JOIN public.profiles p ON c.created_by = p.id
WHERE c.workspace_id IS NULL
ORDER BY c.created_by;

-- Blog posts with author_id but NULL workspace_id
SELECT b.id, b.author_id, p.email as author_email
FROM public.blog_posts b
LEFT JOIN public.profiles p ON b.author_id = p.id
WHERE b.workspace_id IS NULL
ORDER BY b.author_id;

-- Invoices with created_by but NULL workspace_id
SELECT i.id, i.created_by, p.email as creator_email
FROM public.invoices i
LEFT JOIN public.profiles p ON i.created_by = p.id
WHERE i.workspace_id IS NULL
ORDER BY i.created_by;

-- Support tickets with client_id but NULL workspace_id
SELECT s.id, s.client_id, c.created_by as client_creator_id, p.email as client_creator_email
FROM public.support_tickets s
LEFT JOIN public.clients c ON s.client_id = c.id
LEFT JOIN public.profiles p ON c.created_by = p.id
WHERE s.workspace_id IS NULL
ORDER BY s.client_id;
```

## 5. Commerce — store_members Ownership Verification

```sql
-- store_members with store_id = default store
SELECT sm.id, sm.auth_user_id, sm.store_id, s.slug as store_slug
FROM public.store_members sm
LEFT JOIN public.stores s ON sm.store_id = s.id
WHERE sm.store_id IS NOT NULL
ORDER BY sm.store_id;

-- store_members with NULL store_id
SELECT sm.id, sm.auth_user_id, sm.store_id
FROM public.store_members sm
WHERE sm.store_id IS NULL;
```

## 6. Commerce — app_settings store_id Distribution

```sql
SELECT store_id, count(*)
FROM public.app_settings
GROUP BY store_id;
```

## 7. Migration History (Read-Only)

```sql
-- Table name may vary by Supabase project configuration
-- Check common migration tracking table names
SELECT * FROM public.schema_migrations ORDER BY version;

-- Alternative: check Supabase internal tables
-- SELECT * FROM supabase.migrations ORDER BY created_at;
```

**Note:** Table names for migration tracking may vary by Supabase project configuration. Verify the correct table name before executing.

---

## 8. Statement Safety Confirmation

| Statement Type | Count | Present? |
|---------------|-------|----------|
| SELECT | 18+ | YES |
| INSERT | 0 | NO |
| UPDATE | 0 | NO |
| DELETE | 0 | NO |
| TRUNCATE | 0 | NO |
| ALTER | 0 | NO |
| CREATE | 0 | NO |
| DROP | 0 | NO |
| GRANT | 0 | NO |
| REVOKE | 0 | NO |
| EXECUTE | 0 | NO |

All statements are read-only SELECT statements. No data-modifying statements are present.
