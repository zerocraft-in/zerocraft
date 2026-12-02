# ZEROCRAFT ADMIN — PHASE 17.7 MIGRATION INVENTORY AUDIT

## Executive Summary

This report presents an exact filesystem inventory of all Supabase migration files in the Platform and Commerce projects. Counts were determined by actual file enumeration, not from documentation.

**Key Finding:** Reported migration counts in Phase 17.5/17.6 documentation do not match actual filesystem counts.

| Project | Previously Reported | Actual Files | Difference |
|---------|--------------------|--------------|------------|
| Platform | 21 | 24 | +3 |
| Commerce | 20 | 14 | -6 |
| **Overall** | 41 / 44 | **38** | -3 to -6 |

---

## 1. Platform Migration Inventory (24 files)

| # | Filename | Timestamp | Purpose |
|---|----------|-----------|---------|
| 1 | `20261127000001_profiles.sql` | 20261127000001 | Platform user profiles table |
| 2 | `20261127000002_clients.sql` | 20261127000002 | Clients table |
| 3 | `20261127000003_blog_posts.sql` | 20261127000003 | Blog posts table |
| 4 | `20261127000004_support_tickets.sql` | 20261127000004 | Support tickets table |
| 5 | `20261127000005_project_templates.sql` | 20261127000005 | Project templates table |
| 6 | `20261127000006_invoices.sql` | 20261127000006 | Invoices table |
| 7 | `20261128000007_app_settings.sql` | 20261128000007 | App settings table + session functions |
| 8 | `20261128000008_account_security.sql` | 20261128000008 | Account security + session revocation |
| 9 | `20261128000009_account_status.sql` | 20261128000009 | Account status table |
| 10 | `20261128000010_settings_policies.sql` | 20261128000010 | Settings RLS policies (permissive) |
| 11 | `20261128000011_first_user_owner.sql` | 20261128000011 | First user owner assignment |
| 12 | `20261128000012_profile_role_helper.sql` | 20261128000012 | Profile role helper function |
| 13 | `20261129000001_workspaces.sql` | 20261129000001 | Workspaces table |
| 14 | `20261129000002_workspace_members.sql` | 20261129000002 | Workspace membership table |
| 15 | `20261129000003_audit_logs.sql` | 20261129000003 | Audit logs table |
| 16 | `20261129000004_notifications.sql` | 20261129000004 | Notifications table |
| 17 | `20261129000005_media.sql` | 20261129000005 | Media table |
| 18 | `20261130000001_workspace_scoped_rls.sql` | 20261130000001 | Workspace-scoped RLS (hardcoded UUIDs - replaced) |
| 19 | `20261201000001_add_workspace_id_to_tables.sql` | 20261201000001 | Add workspace_id to 5 tables |
| 20 | `20261201000002_platform_rls_policies.sql` | 20261201000002 | Workspace-scoped RLS policies (replaces hardcoded UUIDs) |
| 21 | `20261202000001_app_settings_workspace_id.sql` | 20261202000001 | Add workspace_id to app_settings + backfill |
| 22 | `20261203000004_audit_log_null_workspace_visibility.sql` | 20261203000004 | Restrict NULL-workspace audit visibility |
| 23 | `20261204000001_studio_atomic_last_owner_protection.sql` | 20261204000001 | Studio atomic last-owner RPC functions |
| 24 | `20261204000002_platform_app_settings_rls_correction.sql` | 20261204000002 | Fix w.slug = key::text comparison |

**Timestamp Analysis:**
- All 24 timestamps are unique
- Chronologically ordered (no gaps or inversions)
- No duplicate filenames

---

## 2. Commerce Migration Inventory (14 files)

| # | Filename | Timestamp | Purpose |
|---|----------|-----------|---------|
| 1 | `20261127000001_products.sql` | 20261127000001 | Products table |
| 2 | `20261127000002_orders.sql` | 20261127000002 | Orders table |
| 3 | `20261127000003_customers.sql` | 20261127000003 | Customers table |
| 4 | `20261128000004_store_settings.sql` | 20261128000004 | Store settings table |
| 5 | `20261129000001_inventory_movements.sql` | 20261129000001 | Inventory movements table |
| 6 | `20261129000002_payments.sql` | 20261129000002 | Payments table |
| 7 | `20261130000001_workspace_scoped_rls.sql` | 20261130000001 | Workspace-scoped RLS |
| 8 | `20261201000001_add_store_id_to_tables.sql` | 20261201000001 | Add store_id to 7 tables + backfill |
| 9 | `20261201000002_commerce_rls_policies.sql` | 20261201000002 | Commerce RLS policies |
| 10 | `20261202000001_store_members_security.sql` | 20261202000001 | Store members security restrictions |
| 11 | `20261203000001_add_store_id_to_commerce_app_settings.sql` | 20261203000001 | Add store_id to commerce app_settings |
| 12 | `20261203000002_commerce_app_settings_rls.sql` | 20261203000002 | Store-scoped app_settings RLS |
| 13 | `20261203000003_atomic_last_owner_protection.sql` | 20261203000003 | Store atomic last-owner RPC functions |
| 14 | `20261204000003_store_members_rls_limit1_removal.sql` | 20261204000003 | Remove LIMIT 1 from store_members RLS |

**Timestamp Analysis:**
- All 14 timestamps are unique
- Chronologically ordered
- No duplicate filenames

---

## 3. Reconciliation of Reported Counts

| Project | Phase 17.5 Report | Phase 17.6 Report | Actual (this audit) | Status |
|---------|-------------------|-------------------|---------------------|--------|
| Platform | 21 | 24 | 24 | Phase 17.6 was correct; Phase 17.5 undercounted |
| Commerce | 20 | 15 | 14 | Both reports overcounted; Phase 17.6 was closer |
| Overall | 41 | 44 | 38 | Both reports overcounted |

**Explanation of discrepancies:**
- Platform: Phase 17.5 undercounted by 3 (missed 3 newer migrations)
- Commerce: Phase 17.5 overcounted by 6; Phase 17.6 overcounted by 1
- Overall: Neither report matched actual file count

---

## 4. Duplicate Detection

**Duplicate timestamps:** None found. All 38 migration files have unique timestamps.

**Duplicate filenames:** None found. All filenames are unique.

**Missing migration references:** None found within the filesystem. All migrations referenced by `Applied AFTER` comments exist as files.

**Chronological ordering issues:** None found. All migrations are in chronological order within each project directory.

---

## 5. Migration Application Order (Platform → Commerce)

The migrations must be applied in the following order:

### Platform (24 migrations, chronological):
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
22. `20261203000004_audit_log_null_workspace_visibility.sql`
23. `20261204000001_studio_atomic_last_owner_protection.sql`
24. `20261204000002_platform_app_settings_rls_correction.sql`

### Commerce (14 migrations, chronological):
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
11. `20261203000001_add_store_id_to_commerce_app_settings.sql`
12. `20261203000002_commerce_app_settings_rls.sql`
13. `20261203000003_atomic_last_owner_protection.sql`
14. `20261204000003_store_members_rls_limit1_removal.sql`

---

## 6. Source-Level Verification Status

| Check | Result |
|-------|--------|
| File enumeration | Source-level verified |
| Timestamp uniqueness | Source-level verified |
| Chronological ordering | Source-level verified |
| Duplicate detection | Source-level verified |
| Cross-reference validation | Source-level verified |

**Database-level verification:** NOT performed (no database access permitted per safety rules).
