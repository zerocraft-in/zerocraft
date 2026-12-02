# ZEROCRAFT ADMIN — PHASE 17.6 FINAL SECURITY REMEDIATION REPORT

## Executive Decision

**SOURCE-LEVEL FINAL SECURITY REMEDIATION COMPLETE — STAGING VALIDATION PENDING**

All Phase 17.5 findings have been remediated at the source level. All local checks pass (TypeScript, ESLint, Vitest 109/109, production build). Database-level validation requires staging credentials.

Do not apply migrations or connect to any database without explicit staging approval.

---

## 1. Each Finding and Its Remediation

### Finding 1: Studio Atomic Last-Owner Protection (was TOCTOU vulnerability)

**Severity:** Medium  
**Location:** `apps/admin/lib/settings/members-actions.ts`  
**Status:** FIXED

**Original Problem:** `updateStudioMemberRoleAction` and `removeStudioMemberAction` used client-side count-then-mutate pattern (`isLastStudioOwner()` followed by separate UPDATE/DELETE), creating a TOCTOU race window where two concurrent requests could both pass the last-owner check.

**Remediation:**
- Created migration `20261204000001_studio_atomic_last_owner_protection.sql` with two SECURITY DEFINER functions:
  - `set_studio_member_role_atomic(p_caller_id, p_target_profile_id, p_workspace_id, p_new_role)` — atomic role update with `pg_advisory_xact_lock`
  - `remove_studio_member_atomic(p_caller_id, p_target_profile_id, p_workspace_id)` — atomic member removal with advisory lock
- Both functions: verify caller authorization → acquire advisory lock → check last-owner invariant → perform mutation — all in one transaction
- EXECUTE restricted to `authenticated` role only; `search_path = ''`; schema-qualified references
- Updated `updateStudioMemberRoleAction` and `removeStudioMemberAction` to call RPC functions instead of direct DB operations

**Files changed:**
- `infrastructure/platform/supabase/migrations/20261204000001_studio_atomic_last_owner_protection.sql` (NEW)
- `apps/admin/lib/settings/members-actions.ts` (MODIFIED)

---

### Finding 2: Platform app_settings RLS — Incorrect `w.slug = key::text` Comparison

**Severity:** Medium  
**Location:** `infrastructure/platform/supabase/migrations/20261202000001_app_settings_workspace_id.sql`  
**Status:** FIXED

**Original Problem:** The policy compared `w.slug = key::text` which compares workspace slug `'studio'` against full settings key `'studio.general'` — these never match, causing all workspace-scoped settings reads/writes to fail under RLS.

**Remediation:**
- Created migration `20261204000002_platform_app_settings_rls_correction.sql`
- Replaced `w.slug = key::text` with `w.slug = split_part(app_settings.key, '.', 1)` which correctly extracts the workspace slug prefix from the key
- Added user-scoped SELECT policy for `account.notifications.<authenticated-user-id>` keys
- Preserved notification preferences INSERT/UPDATE policies

**Files changed:**
- `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql` (NEW)

---

### Finding 3: Notification Preferences SELECT Policy Missing

**Severity:** Low  
**Location:** `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql`  
**Status:** FIXED

**Original Problem:** Users could INSERT/UPDATE their own notification preferences but had no SELECT policy for `account.notifications.*` keys where `workspace_id IS NULL`.

**Remediation:** Added SELECT policy:
```sql
create policy "Users can read their own notification preferences"
  on public.app_settings for select
  using (
    auth.role() = 'authenticated'
    and key like 'account.notifications.%'
    and key = 'account.notifications.' || auth.uid()::text
  );
```

**Files changed:**
- `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql` (NEW)

---

### Finding 4: store_members RLS — Non-deterministic `LIMIT 1` without ORDER BY

**Severity:** Low  
**Location:** `infrastructure/commerce/supabase/migrations/20261202000001_store_members_security.sql`  
**Status:** FIXED

**Original Problem:** The `with check` clause used `LIMIT 1` without `ORDER BY` to resolve the caller's store, which could arbitrarily select one of a caller's multiple store memberships.

**Remediation:**
- Created migration `20261204000003_store_members_rls_limit1_removal.sql`
- Replaced `LIMIT 1` subqueries with `EXISTS`-based checks that validate caller membership against the specific store row being accessed
- No arbitrary store selection — membership is verified against the actual store_id of the target row

**Files changed:**
- `infrastructure/commerce/supabase/migrations/20261204000003_store_members_rls_limit1_removal.sql` (NEW)

---

### Finding 5: Server-side store membership validation for settings actions

**Severity:** Medium  
**Location:** `apps/admin/lib/settings/actions.ts`  
**Status:** FIXED

**Original Problem:** Store settings actions accepted `storeId` from FormData but did not verify the caller was a member of that store before writing.

**Remediation:** Added `verifyCallerStoreMembership(auth.caller.userId, storeId.value)` check to all 5 store settings actions:
- `saveStoreGeneralAction`
- `saveStoreInventoryAction`
- `saveStorePaymentsAction`
- `saveStoreShippingAction`
- `saveStoreIntegrationsAction`

**Files changed:**
- `apps/admin/lib/settings/actions.ts` (MODIFIED)

---

### Finding 6: Studio workspace membership validation for member actions

**Severity:** Medium  
**Location:** `apps/admin/lib/settings/members-actions.ts`  
**Status:** FIXED

**Original Problem:** `updateStudioMemberRoleAction` and `removeStudioMemberAction` did not accept or verify a `workspaceId` from FormData — they implicitly operated on the "studio" workspace without explicit caller membership verification.

**Remediation:**
- Added `verifyCallerWorkspaceMembership(callerUserId, workspaceId)` helper
- Added `getStudioMemberInCallerWorkspace(profileId, workspaceId, callerWorkspace)` helper
- Both `updateStudioMemberRoleAction` and `removeStudioMemberAction` now accept `workspaceId` from FormData and verify caller membership before any operation

**Files changed:**
- `apps/admin/lib/settings/members-actions.ts` (MODIFIED)

---

## 2. Migration Changes and Ownership Assumptions

### New migrations (all forward-only, unapplied):

| Migration | Timestamp | Purpose |
|-----------|-----------|---------|
| `20261204000001_studio_atomic_last_owner_protection.sql` | 20261204000001 | Studio atomic last-owner RPC functions |
| `20261204000002_platform_app_settings_rls_correction.sql` | 20261204000002 | Fix `w.slug = key::text` comparison; add notification SELECT policy |
| `20261204000003_store_members_rls_limit1_removal.sql` | 20261204000003 | Remove `LIMIT 1` without `ORDER BY` from store_members RLS |

**Ownership assumptions:**
- No data backfills performed
- No ownership mappings invented
- Existing NULL `workspace_id` / `store_id` records remain NULL until explicitly assigned
- All migrations are additive (no destructive changes)

---

## 3. SECURITY DEFINER and Advisory-Lock Analysis

### New SECURITY DEFINER functions:

| Function | File | search_path | Schema-qualified | EXECUTE granted to | Caller validated inside? |
|----------|------|-------------|------------------|-------------------|--------------------------|
| `set_studio_member_role_atomic` | `20261204000001` | `set search_path = ''` | YES (`public.workspace_members`) | `authenticated` only | YES (caller role, membership, target ownership) |
| `remove_studio_member_atomic` | `20261204000001` | `set search_path = ''` | YES (`public.workspace_members`) | `authenticated` only | YES (caller role, membership, target ownership) |

### Advisory lock analysis:

Both functions acquire `pg_advisory_xact_lock(hashtext('studio_member:' || p_workspace_id::text))` BEFORE performing the owner-count check and mutation. The lock is transaction-scoped (automatically released on commit/rollback).

**Concurrency guarantee:** The advisory lock is acquired before owner-count validation. The owner count and mutation happen in the same transaction. Concurrent operations on the same studio workspace are serialized. The final owner cannot be removed by concurrent requests.

**Error handling:** All exception paths raise errors that propagate to the server action, which returns an error to the client. The invariant cannot be bypassed by error handling.

---

## 4. Effective RLS Policy Inventory

### Platform app_settings (after correction):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Workspace members can read workspace app settings" | `workspace_id IS NOT NULL` AND workspace membership |
| ALL | "Workspace admins can manage workspace app settings" | `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = split_part(key, '.', 1)` |
| INSERT | "Users add their own notification preferences" | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |
| SELECT | "Users can read their own notification preferences" | `key like 'account.notifications.%'` AND `key = 'account.notifications.' || auth.uid()::text` |
| UPDATE | "Users update their own notification preferences" | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |
| DELETE | None | — |

### Commerce app_settings (existing):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Store members can read store app settings" | `store_id IS NOT NULL` AND store membership |
| ALL | "Store owners/admins can manage store app settings" | `store_id IS NOT NULL` AND owner/admin AND store membership |

### store_members (after LIMIT 1 removal):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Store members can view store members" | Same-store membership (EXISTS-based) |
| ALL | "Store owners/admins can manage store members" | Owner/admin + same store (EXISTS-based, no LIMIT 1) |

### audit_logs (existing):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Workspace members can view audit logs" | `workspace_id IS NULL AND actor_id = auth.uid()` OR workspace membership |
| INSERT | "Authenticated users can insert their own audit logs" | `actor_id = auth.uid()` |

---

## 5. Existing-Data Ownership Risks

### Platform (NULL workspace_id):

| Table | Backfill Status | Risk |
|-------|----------------|------|
| clients | NULL (none) | Existing rows inaccessible via new RLS |
| blog_posts | NULL (none) | Existing posts inaccessible |
| support_tickets | NULL (none) | Existing tickets inaccessible |
| project_templates | NULL (none) | Existing templates inaccessible |
| invoices | NULL (none) | Existing invoices inaccessible |
| app_settings | Backfilled to studio/store by key prefix | studio.* → studio workspace, store.* → store workspace |
| audit_logs | NULL (user-scoped) | NULL rows visible only to actor (new policy) |

### Commerce (default-store backfill from Phase 17.4):

| Table | Backfill | Risk |
|-------|----------|------|
| products | Default store (slug='store') | Assumes single-store ownership |
| orders | Default store | Assumes single-store ownership |
| store_customers | Default store | Assumes single-store ownership |
| warehouses | Default store | Assumes single-store ownership |
| store_members | Default store | Assumes single-store ownership |
| inventory_movements | Default store | Assumes single-store ownership |
| payments | Default store | Assumes single-store ownership |
| app_settings | NULL (none, new column) | Existing rows inaccessible via store-scoped RLS |

**Critical:** Commerce default-store backfill assumes all existing commerce data belongs to one store. This is unverified. No migration ownership mapping should be assumed correct without evidence.

---

## 6. Tests Added and Exact Results

### New test file: `apps/admin/tests/unit/security-gap-remediation.test.ts` (16 tests)

| Test Group | Tests | Description |
|------------|-------|-------------|
| Studio Atomic Last-Owner Protection | 4 | RPC call verification, concurrent last-owner rejection, workspace membership rejection |
| Cross-Workspace app_settings Access | 2 | Studio settings don't pass store_id; integrations don't expose secrets |
| Notification Preference Ownership | 2 | Writes to user-scoped key; reads own preferences only |
| Cross-Store store_members Access | 2 | Rejects caller not in target store (update + remove) |
| Multiple Store Memberships | 2 | Explicit store_id verification; null for non-member store |
| Ownership Mapping with NULL Records | 2 | getWorkspaceIdBySlug returns null; NULL workspace_id handled gracefully |
| Parent-Child Tenant Consistency | 2 | Warehouse scoped to caller store; cross-store warehouse modification denied |

### Total test suite: 109 tests across 6 files, all passing

| Test File | Tests | Classification |
|-----------|-------|----------------|
| `tests/unit/permissions.test.ts` | 28 | Pure unit tests (no DB) |
| `tests/unit/validate.test.ts` | 19 | Pure unit tests (no DB) |
| `tests/unit/blog-schema.test.ts` | 8 | Pure unit tests (no DB) |
| `tests/unit/idor-remediation.test.ts` | 22 | Mocked Supabase authorization tests |
| `tests/unit/tenant-isolation.test.ts` | 16 | Mocked Supabase authorization tests |
| `tests/unit/security-gap-remediation.test.ts` | 16 | Mocked Supabase authorization tests |

**Classification:**
- Pure unit tests: 55 tests
- Mocked Supabase authorization tests: 54 tests
- Tests requiring actual PostgreSQL/RLS: 0 tests
- Concurrency tests requiring actual PostgreSQL: 0 tests

**Important:** Mocked unit tests verify application-level authorization logic but cannot verify database-level RLS enforcement or transaction safety.

---

## 7. Remaining Risks and Staging Prerequisites

### Remaining risks:

| Risk | Severity | Mitigation |
|------|----------|------------|
| Advisory lock concurrency not tested at database level | Medium | Requires staging validation with real PostgreSQL |
| Legacy app_settings rows have NULL store_id | Low | Not accessible via store-scoped RLS |
| Multi-store users with LIMIT 1 without ORDER BY in store_members RLS | Fixed | Replaced with EXISTS-based checks |
| Studio last-owner protection only via RPC (client could bypass) | Low | Server actions always use RPC; direct DB access not exposed to clients |
| Commerce default-store backfill assumes single-store ownership | Medium | Requires data migration review before staging |
| Platform workspace_id columns not backfilled (5 tables) | High | Requires separate data migration |

### Prerequisites for staging validation:

1. Provide staging Supabase credentials via secure channel
2. Take staging database backup
3. Apply all 44 migrations in chronological order
4. Run data migration to assign workspace_id to platform records
5. Run E2E tests: cross-tenant isolation, last-owner concurrency, NULL-workspace audit visibility
6. Request production deployment approval after staging validation

**Do not deploy or apply migrations.**
