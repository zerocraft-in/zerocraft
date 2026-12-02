# ZEROCRAFT ADMIN — PHASE 17.9 FINAL REPORT

## Final Decision

**SOURCE FIX COMPLETE — OWNERSHIP REVIEW PENDING**

The notification preferences RLS regression has been fixed at the source level. All local checks pass (TypeScript, ESLint, Vitest 116/116, production build). Database-level validation requires staging credentials and ownership verification.

---

## 1. Notification RLS Regression — FIXED

**File:** `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql`

The correction migration dropped the old INSERT and UPDATE policies for `account.notifications.*` keys without recreating them. This migration now restores:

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

**Verification:**
- `saveNotificationPreferencesAction()` uses `createServerSupabaseClient()` (session-scoped) → `writePlatformSetting(accountNotificationsKey(caller.userId), ...)` → upsert with `workspace_id = NULL` → matches notification INSERT policy
- `getNotificationPreferences()` uses `createServerSupabaseClient()` (session-scoped) → `readPlatformSetting(accountNotificationsKey(userId), ...)` → SELECT with `key = account.notifications.<userId>` → matches notification SELECT policy
- No DELETE operation exists for notification preferences — no DELETE policy needed

---

## 2. Platform Ownership Design

Six platform tables were audited for `workspace_id` and `created_by`/`author_id` columns:

| Table | workspace_id | created_by/author_id | Classification |
|-------|-------------|---------------------|----------------|
| profiles | NO | NO | UNSUPPORTED (global table) |
| clients | YES | YES | PARTIALLY SUPPORTED |
| blog_posts | YES | YES (author_id) | PARTIALLY SUPPORTED |
| support_tickets | YES | NO | PARTIALLY SUPPORTED |
| project_templates | YES | NO | UNSUPPORTED |
| invoices | YES | YES | PARTIALLY SUPPORTED |

**Correction from Phase 17.8:** Only 3 of 5 workspace-owned tables have a creator column (not 5 of 6). `support_tickets` has no `created_by` column, and `project_templates` has no creator column at all.

**All 5 workspace-owned tables** have `workspace_id = NULL` for existing records — no backfill was performed.

---

## 3. Commerce Ownership Design

Seven commerce tables were audited for `store_id`:

| Table | store_id Status | Classification |
|-------|----------------|----------------|
| products | Default store (backfilled) | UNSUPPORTED |
| orders | Default store (backfilled) | UNSUPPORTED |
| store_customers | Default store (backfilled) | PARTIALLY SUPPORTED |
| warehouses | Default store (backfilled) | UNSUPPORTED |
| store_members | Default store (backfilled) | PARTIALLY SUPPORTED |
| inventory_movements | Default store (backfilled) | PARTIALLY SUPPORTED |
| payments | Default store (backfilled) | PARTIALLY SUPPORTED |
| app_settings | NULL (no backfill) | UNSUPPORTED |

**Commerce default-store backfill assumption:** Migration `20261201000001_add_store_id_to_tables.sql` backfills ALL existing commerce rows to the default store (slug='store'). This assumption CANNOT be independently established from source code.

---

## 4. Parent-Child Tenant Integrity Design

All parent-child relationships in Commerce share `store_id` columns:

| Parent | Child | FK Column | Composite FK Recommended? |
|--------|-------|-----------|--------------------------|
| orders | order_items | order_items.order_id → orders.id | Yes |
| orders | payments | payments.order_id → orders.id | Yes |
| products | inventory_movements | inventory_movements.product_id → products.id | Yes |
| warehouses | inventory_movements | inventory_movements.warehouse_id → warehouses.id | Yes |
| stores | store_members | store_members.store_id → stores.id | No (already direct FK) |

**No schema changes implemented in this phase.** Composite FKs require data migration and unique index creation first.

---

## 5. Settings Security Review

| Check | Status |
|-------|--------|
| Session-scoped reads/writes | PASS |
| Owner/admin permission for settings writes | PASS |
| Notification preference ownership (user-scoped) | PASS |
| Integration credential access (key IDs only, owner-only write) | PASS |
| No permissive policy OR bypass | PASS |
| Platform settings writes use session-scoped client | PASS |
| Commerce settings writes use service-role client | PARTIALLY SUPPORTED (app-level auth) |

**Key finding:** No payment-provider private keys or access tokens are stored in `app_settings`. Integration settings contain only key IDs and publishable keys.

---

## 6. Ownership Approval Template

**File:** `apps/admin/PHASE_17_9_OWNERSHIP_APPROVAL_TEMPLATE.md`

Contains record-level templates for:
- Platform: clients, blog_posts, support_tickets, project_templates, invoices
- Commerce: products, orders, store_customers, warehouses, store_members, inventory_movements, payments, app_settings

Each template row includes: Database, Table, Record ID, Current store_id/workspace_id, Proposed owner, Evidence, Confidence, Reviewer, Approval status, Assignment audit reference.

**No record data has been populated** — all fields are empty and require manual review.

---

## 7. Local Check Results

| Check | Result |
|-------|--------|
| TypeScript strict (`tsc --noEmit`) | PASS (0 errors) |
| ESLint (`next lint`) | PASS (0 warnings, 0 errors) |
| Vitest (`vitest run`) | PASS (116/116) |
| Production build (`next build`) | PASS (39 pages) |

**Local checks do NOT prove PostgreSQL RLS enforcement or transaction safety.**

---

## 8. Remaining Blockers

| Blocker | Severity | Description |
|---------|----------|-------------|
| Platform `workspace_id` columns not backfilled (5 tables) | High | Existing rows have NULL workspace_id — inaccessible via RLS |
| Commerce default-store backfill assumption | Medium | All commerce records assigned to default store — unverified |
| Commerce `app_settings` NULL `store_id` | Low | Existing rows inaccessible via store-scoped RLS |
| Missing composite FKs for parent-child integrity | Low | Application-level validation is only protection |
| `created_by` column existence unverified for platform tables | High | Schema inspection revealed no `created_by` on support_tickets, project_templates |

---

## 9. Staging Prerequisites Checklist

| Prerequisite | Status |
|-------------|--------|
| Staging Supabase credentials provided via secure channel | PENDING |
| Staging database backup taken | PENDING |
| Migration plan reviewed (44 migrations total) | COMPLETE |
| Existing-data ownership mapping reviewed | COMPLETE (ownership risk registers created) |
| Staging-only credentials configured | PENDING |
| RLS and cross-tenant test plan defined | PENDING |
| Rollback strategy documented (restore from backup) | COMPLETE |
| Explicit human approval obtained | PENDING |
| Notification RLS regression fixed | COMPLETE |
| Ownership mapping completed for all NULL-ownership records | PENDING |

---

## 10. Files Created/Modified in Phase 17.9

### Modified
- `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql` — Added INSERT and UPDATE policies for notification preferences

### Created
- `apps/admin/tests/unit/notification-rls.test.ts` — 7 mocked notification RLS tests
- `apps/admin/PHASE_17_9_PLATFORM_OWNERSHIP_DESIGN.md`
- `apps/admin/PHASE_17_9_COMMERCE_OWNERSHIP_DESIGN.md`
- `apps/admin/PHASE_17_9_PARENT_CHILD_INTEGRITY_DESIGN.md`
- `apps/admin/PHASE_17_9_SETTINGS_SECURITY_REVIEW.md`
- `apps/admin/PHASE_17_9_OWNERSHIP_APPROVAL_TEMPLATE.md`
- `apps/admin/PHASE_17_9_FINAL_REPORT.md`

---

## 11. Final Decision

**SOURCE FIX COMPLETE — OWNERSHIP REVIEW PENDING**

The notification RLS regression is fixed at the source level. All local checks pass. However, actual record ownership for existing database records remains unknown, and staging validation cannot proceed until ownership is verified and mapped.

**Do not apply migrations or connect to any database without explicit staging approval.**
