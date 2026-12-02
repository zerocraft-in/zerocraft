# ZEROCRAFT ADMIN — PHASE 18.0 MIGRATION INVENTORY REPORT

## 1. Actual Migration Inventory (Filesystem-Verified)

All counts below are from actual filesystem enumeration, not from documentation.

### Platform Supabase Migrations (24 files)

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
| 18 | `20261130000001_workspace_scoped_rls.sql` | 20261130000001 | Workspace-scoped RLS (replaced) |
| 19 | `20261201000001_add_workspace_id_to_tables.sql` | 20261201000001 | Add workspace_id to 5 tables |
| 20 | `20261201000002_platform_rls_policies.sql` | 20261201000002 | Workspace-scoped RLS policies |
| 21 | `20261202000001_app_settings_workspace_id.sql` | 20261202000001 | Add workspace_id to app_settings |
| 22 | `20261203000004_audit_log_null_workspace_visibility.sql` | 20261203000004 | Restrict NULL-workspace audit visibility |
| 23 | `20261204000001_studio_atomic_last_owner_protection.sql` | 20261204000001 | Studio atomic last-owner RPC |
| 24 | `20261204000002_platform_app_settings_rls_correction.sql` | 20261204000002 | Fix app_settings RLS key comparison |

### Commerce Supabase Migrations (14 files)

| # | Filename | Timestamp | Purpose |
|---|----------|-----------|---------|
| 1 | `20261127000001_products.sql` | 20261127000001 | Products table |
| 2 | `20261127000002_orders.sql` | 20261127000002 | Orders table |
| 3 | `20261127000003_customers.sql` | 20261127000003 | Customers table |
| 4 | `20261128000004_store_settings.sql` | 20261128000004 | Store settings table |
| 5 | `20261129000001_inventory_movements.sql` | 20261129000001 | Inventory movements table |
| 6 | `20261129000002_payments.sql` | 20261129000002 | Payments table |
| 7 | `20261130000001_workspace_scoped_rls.sql` | 20261130000001 | Workspace-scoped RLS |
| 8 | `20261201000001_add_store_id_to_tables.sql` | 20261201000001 | Add store_id to 7 tables + default store |
| 9 | `20261201000002_commerce_rls_policies.sql` | 20261201000002 | Commerce RLS policies |
| 10 | `20261202000001_store_members_security.sql` | 20261202000001 | Store members security |
| 11 | `20261203000001_add_store_id_to_commerce_app_settings.sql` | 20261203000001 | Add store_id to commerce app_settings |
| 12 | `20261203000002_commerce_app_settings_rls.sql` | 20261203000002 | Store-scoped app_settings RLS |
| 13 | `20261203000003_atomic_last_owner_protection.sql` | 20261203000003 | Store atomic last-owner RPC |
| 14 | `20261204000003_store_members_rls_limit1_removal.sql` | 20261204000003 | Remove LIMIT 1 from store_members RLS |

### Inventory Summary

| Project | Actual Count | Phase 17.5 Reported | Phase 17.6 Reported | Discrepancy |
|---------|-------------|---------------------|---------------------|-------------|
| Platform | 24 | 21 | 24 | Phase 17.5 undercounted by 3 |
| Commerce | 14 | 20 | 15 | Phase 17.5 overcounted by 6; Phase 17.6 overcounted by 1 |
| **Total** | **38** | **41** | **44** | Both reports overcounted |

## 2. Timestamp Analysis

All 38 migration files have **unique timestamps**. No duplicates detected.

All migrations are **chronologically ordered** within each project directory. No ordering inversions detected.

## 3. Migration Dependency Chain

### Platform Migration Chain (in application order):

```
20261127000001_profiles.sql
→ 20261127000002_clients.sql
→ 20261127000003_blog_posts.sql
→ 20261127000004_support_tickets.sql
→ 20261127000005_project_templates.sql
→ 20261127000006_invoices.sql
→ 20261128000007_app_settings.sql
→ 20261128000008_account_security.sql
→ 20261128000009_account_status.sql
→ 20261128000010_settings_policies.sql
→ 20261128000011_first_user_owner.sql
→ 20261128000012_profile_role_helper.sql
→ 20261129000001_workspaces.sql
→ 20261129000002_workspace_members.sql
→ 20261129000003_audit_logs.sql
→ 20261129000004_notifications.sql
→ 20261129000005_media.sql
→ 20261130000001_workspace_scoped_rls.sql
→ 20261201000001_add_workspace_id_to_tables.sql
→ 20261201000002_platform_rls_policies.sql
→ 20261202000001_app_settings_workspace_id.sql
→ 20261203000004_audit_log_null_workspace_visibility.sql
→ 20261204000001_studio_atomic_last_owner_protection.sql
→ 20261204000002_platform_app_settings_rls_correction.sql
```

### Commerce Migration Chain (in application order):

```
20261127000001_products.sql
→ 20261127000002_orders.sql
→ 20261127000003_customers.sql
→ 20261128000004_store_settings.sql
→ 20261129000001_inventory_movements.sql
→ 20261129000002_payments.sql
→ 20261130000001_workspace_scoped_rls.sql
→ 20261201000001_add_store_id_to_tables.sql
→ 20261201000002_commerce_rls_policies.sql
→ 20261202000001_store_members_security.sql
→ 20261203000001_add_store_id_to_commerce_app_settings.sql
→ 20261203000002_commerce_app_settings_rls.sql
→ 20261203000003_atomic_last_owner_protection.sql
→ 20261204000003_store_members_rls_limit1_removal.sql
```

### Cross-Project Dependency Notes

Platform migrations must be applied before commerce migrations where commerce references platform resources (e.g., store_members.auth_user_id → auth.users via profiles). However, the two Supabase projects are independent — there is no cross-project FK enforcement at the database level.

## 4. Migration History Verification Status

**Source-level:** All 38 migration files exist on the filesystem with unique timestamps and chronological ordering.

**Database-level:** NOT VERIFIED. No database connection was made. The applied migration history in staging (if any) cannot be confirmed without database access.

### Migration `20261204000002_platform_app_settings_rls_correction.sql`

This migration was created in Phase 17.8 to fix the notification RLS regression. It drops and recreates policies on `public.app_settings`. If this migration has already been applied to a staging database, editing the source file will NOT change the database — a new forward-only migration would be required.

**Status:** Source file exists. Database application status: UNKNOWN (no database access).

---

## 5. Missing Migration References

No migration file references a missing migration file. All cross-references (e.g., "Applied AFTER ...") point to files that exist on the filesystem.

---

## 6. Source-Level vs Database-Level Status

| Check | Source-Level | Database-Level |
|-------|-------------|----------------|
| Migration inventory | VERIFIED (filesystem) | NOT VERIFIED |
| Timestamp uniqueness | VERIFIED (filesystem) | NOT VERIFIED |
| Chronological ordering | VERIFIED (filesystem) | NOT VERIFIED |
| Migration dependency chain | VERIFIED (source) | NOT VERIFIED |
| Applied migration history | NOT CHECKED | NOT CHECKED |

---

**Do not connect to any database without explicit staging approval.**
