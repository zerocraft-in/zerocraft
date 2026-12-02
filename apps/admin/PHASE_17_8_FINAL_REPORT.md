# ZEROCRAFT ADMIN — PHASE 17.8 FINAL REPORT

## Final Decision

**SOURCE FIX COMPLETE — OWNERSHIP REVIEW PENDING**

The notification preferences RLS regression has been fixed at the source level. All local checks pass (TypeScript, ESLint, Vitest 116/116, production build). Database-level validation requires staging credentials and ownership verification.

---

## 1. Notification RLS Regression Fix

### Problem

Migration `20261204000002_platform_app_settings_rls_correction.sql` dropped the old INSERT and UPDATE policies for `account.notifications.*` keys but only recreated a SELECT policy. The replacement "Workspace admins can manage workspace app settings" ALL policy requires `workspace_id IS NOT NULL`, which excludes notification preference rows (which have `workspace_id IS NULL`).

**Impact:** `saveNotificationPreferencesAction()` would fail with an RLS violation because no INSERT/UPDATE policy allows writing rows with `workspace_id IS NULL` and key matching `account.notifications.*`.

### Fix Applied

**File:** `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql`

Added back the INSERT and UPDATE policies for notification preferences:

```sql
create policy "Users add their own notification preferences"
  on public.app_settings for insert
  with check (
    auth.role() = 'authenticated'
    and key = 'account.notifications.' || auth.uid()::text
    and workspace_id is null
  );

create policy "Users update their own notification preferences"
  on public.app_settings for update
  using (
    auth.role() = 'authenticated'
    and key = 'account.notifications.' || auth.uid()::text
    and workspace_id is null
  )
  with check (
    auth.role() = 'authenticated'
    and key = 'account.notifications.' || auth.uid()::text
    and workspace_id is null
  );
```

### Complete Effective Policy Set After Fix

| Policy | Operation | Condition |
|--------|-----------|-----------|
| "Workspace members can read workspace app settings" | SELECT | `workspace_id IS NOT NULL` AND workspace membership |
| "Workspace admins can manage workspace app settings" | ALL | `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = split_part(key, '.', 1)` |
| "Users can read their own notification preferences" | SELECT | `key LIKE 'account.notifications.%'` AND `key = 'account.notifications.' || auth.uid()::text` |
| "Users add their own notification preferences" | INSERT | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |
| "Users update their own notification preferences" | UPDATE | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |

### PostgreSQL Permissive Policy OR Behavior

PostgreSQL combines multiple permissive policies with OR. For `app_settings`:
- **Workspace settings (workspace_id IS NOT NULL):** Accessible via workspace member SELECT policy OR workspace admin ALL policy
- **Notification preferences (workspace_id IS NULL):** Accessible via user-specific SELECT/INSERT/UPDATE policies only
- **Cross-access prevention:** A user cannot read another user's notification preferences because the policy requires `key = 'account.notifications.' || auth.uid()::text`

### Application Code Path

- `saveNotificationPreferencesAction()` uses `createServerSupabaseClient()` (session-scoped) → `writePlatformSetting(accountNotificationsKey(caller.userId), ...)` → upsert with `workspace_id = NULL` → matches notification INSERT policy
- `getNotificationPreferences()` uses `createServerSupabaseClient()` (session-scoped) → `readPlatformSetting(accountNotificationsKey(userId), ...)` → SELECT with `key = account.notifications.<userId>` → matches notification SELECT policy

### No DELETE Operation

The application does not have a delete operation for notification preferences. No DELETE policy is needed.

### Migration Safety

The correction migration is safe to apply:
- All `drop policy if exists` statements are idempotent
- The migration is additive (only adds policies)
- No data is modified by the migration itself

---

## 2. Platform Ownership Schema Audit Summary

Six platform tables were audited for `created_by` and `workspace_id` columns:

| Table | created_by | workspace_id | Ownership Strategy | Classification |
|-------|-----------|-------------|-------------------|----------------|
| profiles | NO | NO | N/A — profiles are global | UNSUPPORTED |
| clients | YES | YES (added) | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| blog_posts | YES (author_id) | YES (added) | author_id → profiles → workspace_members | PARTIALLY SUPPORTED |
| support_tickets | NO | YES (added) | client_id → clients.created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| project_templates | NO | YES (added) | None — no creator column | UNSUPPORTED |
| invoices | YES | YES (added) | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |

**Key finding:** 5 of 6 tables have `workspace_id = NULL` for existing records (no backfill was performed). `project_templates` has no ownership column at all.

**Reconciliation:** Manual review required for all NULL workspace_id records. No ownership mappings have been invented or backfilled.

---

## 3. Commerce Ownership Audit Summary

### Commerce Tables with store_id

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

**Key finding:** Commerce migration `20261201000001_add_store_id_to_tables.sql` backfills ALL existing rows to the default store (slug='store'). This single-store assumption CANNOT be independently established from source code.

### Parent-Child Tenant Integrity

Schema-level integrity is consistent (all parent-child relationships share `store_id` columns), but data-level integrity depends on the default-store backfill being correct. No composite foreign keys exist for same-store enforcement.

---

## 4. Local Check Results

| Check | Result |
|-------|--------|
| TypeScript strict (`tsc --noEmit`) | PASS (0 errors) |
| ESLint (`next lint`) | PASS (0 warnings, 0 errors) |
| Vitest (`vitest run`) | PASS (116/116) |
| Production build (`next build`) | PASS (39 pages) |

**Important:** Local checks do NOT prove PostgreSQL RLS enforcement or transaction safety.

---

## 5. Blocker Status

**BLOCKED — OWNERSHIP MAPPING**

### Blocker B1 — Ownership Mapping

Actual record ownership is unknown for:
- 5 platform tables with NULL `workspace_id` (clients, blog_posts, support_tickets, project_templates, invoices)
- Commerce `app_settings` with NULL `store_id`
- All commerce records backfilled to default store (assumption unverified)

**Required before staging:** Manual ownership review and assignment for all NULL-ownership records. See `PHASE_17_8_COMMERCE_OWNERSHIP_AUDIT.md` and `PHASE_17_8_PLATFORM_OWNERSHIP_SCHEMA_AUDIT.md` for detailed reconciliation procedures.

### Blocker B2 — Source Security Finding (RESOLVED)

The platform app_settings correction migration now includes INSERT and UPDATE policies for `account.notifications.*` keys. `saveNotificationPreferencesAction()` will not fail with an RLS violation after applying this migration.

---

## 6. Staging Prerequisites Checklist

| Prerequisite | Status |
|-------------|--------|
| Staging Supabase credentials provided via secure channel | PENDING |
| Staging database backup taken | PENDING |
| Migration plan reviewed (38 migrations total: 24 platform + 14 commerce) | COMPLETE |
| Existing-data ownership mapping reviewed | COMPLETE (ownership risk registers created) |
| Staging-only credentials configured | PENDING |
| RLS and cross-tenant test plan defined | PENDING |
| Rollback strategy documented (restore from backup) | COMPLETE |
| Explicit human approval obtained | PENDING |
| Notification RLS regression fixed | COMPLETE |
| Ownership mapping completed for all NULL-ownership records | PENDING |

---

## 7. Files Created/Modified in Phase 17.8

### Modified
- `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql` — Added INSERT and UPDATE policies for notification preferences

### Created
- `apps/admin/tests/unit/notification-rls.test.ts` — 7 mocked notification RLS tests
- `apps/admin/PHASE_17_8_NOTIFICATION_RLS_REMEDIATION.md`
- `apps/admin/PHASE_17_8_PLATFORM_OWNERSHIP_SCHEMA_AUDIT.md`
- `apps/admin/PHASE_17_8_COMMERCE_OWNERSHIP_AUDIT.md`
- `apps/admin/PHASE_17_8_FINAL_REPORT.md`

---

## 8. Final Decision

**SOURCE FIX COMPLETE — OWNERSHIP REVIEW PENDING**

The notification RLS regression is fixed at the source level. All local checks pass. However, actual record ownership for existing database records remains unknown, and staging validation cannot proceed until ownership is verified and mapped.

**Do not apply migrations or connect to any database without explicit staging approval.**
