# ZEROCRAFT ADMIN — PHASE 17.4 TENANT ISOLATION REMEDIATION REPORT

## Executive Status

**SOURCE-LEVEL TENANT ISOLATION REMEDIATION COMPLETE — STAGING VALIDATION PENDING**

All Phase 17.3 findings have been remediated at the source level. All local checks pass (TypeScript, ESLint, Vitest 93/93, production build). Database-level validation requires staging credentials.

---

## 1. Each Finding and Its Remediation

### Finding 1: Commerce app_settings lacks store_id isolation (MEDIUM)

**Root Cause:** The commerce `public.app_settings` table had no `store_id` column. The RLS policy "Store members can manage app_settings" allowed any authenticated store member to read/write ALL commerce settings regardless of store ownership.

**Remediation:**
- Created migration `20261203000001_add_store_id_to_commerce_app_settings.sql` — adds `store_id` column (nullable, FK to `stores.id`) with index
- Created migration `20261203000002_commerce_app_settings_rls.sql` — replaces permissive policy with store-scoped SELECT and ALL policies requiring `store_id = caller's store` and owner/admin role
- Updated `writeStoreSetting()` in `data.ts` to accept `storeId` parameter and include it in upsert payload
- Updated `readStoreSetting()` in `data.ts` to accept `storeId` parameter and filter by it
- Updated all `getStore*()` functions (`getStoreGeneral`, `getStoreInventory`, `getStorePayments`, `getStoreShipping`, `getStoreIntegrations`, `getWarehouses`, `getStoreMembers`, `getLowStockProducts`) to accept optional `storeId` parameter
- Updated all `saveStore*()` actions in `actions.ts` to accept `storeId` from FormData, verify caller membership via `verifyCallerStoreMembership()`, and pass `store_id` to `writeStoreSetting()`

**Files changed:**
- `infrastructure/commerce/supabase/migrations/20261203000001_add_store_id_to_commerce_app_settings.sql` (NEW)
- `infrastructure/commerce/supabase/migrations/20261203000002_commerce_app_settings_rls.sql` (NEW)
- `apps/admin/lib/settings/data.ts` (MODIFIED)
- `apps/admin/lib/settings/actions.ts` (MODIFIED)

---

### Finding 2: Non-deterministic active-store resolution (MEDIUM)

**Root Cause:** `getCallerStoreId()` used `.maybeSingle()` without `ORDER BY`, returning an arbitrary store for users with multiple memberships.

**Remediation:**
- Replaced `getCallerStoreId()` with `verifyCallerStoreMembership(callerUserId, storeId)` which verifies the caller is a member of a SPECIFIC store (never selects arbitrarily)
- All store actions (`updateStoreMemberRoleAction`, `removeStoreMemberAction`, `inviteStoreMemberAction`, `createWarehouseAction`, `updateWarehouseAction`, `setDefaultWarehouseAction`, `deleteWarehouseAction`) now accept `storeId` from FormData and verify membership before any operation
- All settings actions (`saveStoreGeneralAction`, `saveStoreInventoryAction`, `saveStorePaymentsAction`, `saveStoreShippingAction`, `saveStoreIntegrationsAction`) now accept `storeId` from FormData and verify caller membership

**Files changed:**
- `apps/admin/lib/settings/members-actions.ts` (MODIFIED)
- `apps/admin/lib/settings/actions.ts` (MODIFIED)

---

### Finding 3: Last-owner TOCTOU race (MEDIUM)

**Root Cause:** Client-side count-then-mutate pattern had a time-of-check-to-time-of-use window. Concurrent requests could both pass the last-owner check.

**Remediation:**
- Created migration `20261203000003_atomic_last_owner_protection.sql` with two SECURITY DEFINER functions:
  - `set_store_member_role_atomic(p_caller_id, p_target_id, p_store_id, p_new_role)` — atomic role update with advisory lock
  - `remove_store_member_atomic(p_caller_id, p_target_id, p_store_id)` — atomic member removal with advisory lock
- Both functions: verify caller authorization, acquire `pg_advisory_xact_lock` on store, check last-owner invariant, perform mutation — all in one transaction
- EXECUTE restricted to authenticated users; `search_path = ''`; schema-qualified references
- Updated `updateStoreMemberRoleAction` and `removeStoreMemberAction` to call these RPC functions instead of client-side check-then-mutate

**Files changed:**
- `infrastructure/commerce/supabase/migrations/20261203000003_atomic_last_owner_protection.sql` (NEW)
- `apps/admin/lib/settings/members-actions.ts` (MODIFIED)

---

### Finding 4: NULL-workspace audit log visibility (LOW)

**Root Cause:** Audit log SELECT policy allowed all authenticated users to read rows where `workspace_id IS NULL`, exposing account-level audit events globally.

**Remediation:**
- Created migration `20261203000004_audit_log_null_workspace_visibility.sql` — updates SELECT policy to scope NULL-workspace rows to `actor_id = auth.uid()` only; workspace-scoped rows remain visible to workspace members

**Files changed:**
- `infrastructure/platform/supabase/migrations/20261203000004_audit_log_null_workspace_visibility.sql` (NEW)

---

### Finding 5: Platform app_settings migration review (DOCUMENTED)

**Review:** The effective RLS policies are from `20261202000001_app_settings_workspace_id.sql`, which replaced all earlier policies via `drop policy if exists`. The older permissive policy ("Team can read app settings" from `20261127000007_app_settings.sql`) was dropped by `20261201000002_platform_rls_policies.sql`, which was in turn replaced by `20261202000001_app_settings_workspace_id.sql`. No orphaned permissive policies remain.

**Status:** No corrective migration needed. The effective policies require workspace membership + owner/admin role + slug matching for all operations.

---

### Finding 6: Invitation email uniqueness (DOCUMENTED)

**Decision:** Multi-store membership IS valid — the same user/email can belong to multiple stores. Uniqueness is enforced per-store (already implemented in Phase 17.2: `inviteStoreMemberAction` checks `.eq('email', email).eq('store_id', storeId)`).

**Status:** No code change needed. Documented decision.

---

## 2. Source File Paths and Code Evidence

### verifyCallerStoreMembership (deterministic store resolution)
**File:** `apps/admin/lib/settings/members-actions.ts`, lines 42-50

```typescript
export async function verifyCallerStoreMembership(
  callerUserId: string,
  storeId: string
): Promise<{ storeId: string; callerRole: string | null } | null> {
  const commerce = createCommerceAdminClient()
  const { data } = await commerce
    .from('store_members')
    .select('store_id, role')
    .eq('auth_user_id', callerUserId)
    .eq('store_id', storeId)
    .maybeSingle()
  return data ? { storeId: data.store_id, callerRole: data.role ?? null } : null
}
```
Never uses `LIMIT 1` or arbitrary selection. Caller must supply `storeId` and membership is verified.

### Atomic last-owner protection (RPC functions)
**File:** `infrastructure/commerce/supabase/migrations/20261203000003_atomic_last_owner_protection.sql`

```sql
perform pg_advisory_xact_lock(hashtext('store_member:' || p_store_id::text));
```
Advisory lock acquired before last-owner check, released automatically at transaction end. All mutation happens inside the same transaction.

### Store-scoped settings write
**File:** `apps/admin/lib/settings/actions.ts`, `saveStoreGeneralAction` (lines 231-280)

```typescript
const callerStore = await verifyCallerStoreMembership(auth.caller.userId, storeId.value)
if (!callerStore) {
  return { status: 'error', message: 'You are not a member of that store.' }
}
...
await writeStoreSetting(SETTINGS_KEYS.storeGeneral, result.values, auth.caller.userId, storeId.value)
```

---

## 3. Migration Changes and Ownership Assumptions

### New migrations (forward-only, not applied):

| Migration | Purpose |
|-----------|---------|
| `20261203000001_add_store_id_to_commerce_app_settings.sql` | Adds `store_id` column to commerce `app_settings` (nullable, no backfill) |
| `20261203000002_commerce_app_settings_rls.sql` | Store-scoped RLS policies replacing permissive policy |
| `20261203000003_atomic_last_owner_protection.sql` | SECURITY DEFINER functions with advisory locking |
| `20261203000004_audit_log_null_workspace_visibility.sql` | Restricts NULL-workspace audit rows to actor |

### Ownership assumptions:
- Existing commerce `app_settings` rows have `store_id = NULL` (no backfill performed per safety restrictions)
- RLS policies require `store_id IS NOT NULL` for new rows, so legacy NULL rows are not accessible via store-scoped policies
- No ownership mappings invented or backfilled

---

## 4. RLS Policy Review

### Commerce app_settings (NEW policies):
```sql
-- SELECT: store members can read their store's settings
using (auth.role() = 'authenticated'
  and store_id is not null
  and exists (select 1 from store_members sm
    where sm.store_id = app_settings.store_id
      and sm.auth_user_id = auth.uid()))

-- ALL: store owners/admins can manage their store's settings
using (auth.role() = 'authenticated'
  and store_id is not null
  and exists (select 1 from store_members sm
    where sm.store_id = app_settings.store_id
      and sm.auth_user_id = auth.uid()
      and sm.role in ('owner', 'admin')))
with check (same as using)
```

### Audit logs (UPDATED policy):
```sql
-- NULL-workspace rows visible only to actor
(workspace_id is null and actor_id = auth.uid())
or (
  workspace_id is not null
  and exists (select 1 from workspace_members wm
    where wm.workspace_id = audit_logs.workspace_id
      and wm.profile_id = auth.uid())
)
```

### store_members (UNCHANGED from Phase 17.2):
Same-table references in policy subqueries are executed with table owner privileges — no infinite recursion. `LIMIT 1` without `ORDER BY` is a pre-existing limitation for multi-store users.

---

## 5. Concurrency Design and Limitations

### Atomic last-owner protection:
- Uses `pg_advisory_xact_lock(hashtext('store_member:' || store_id))` for store-scoped serialization
- Lock is transaction-scoped (released automatically on commit/rollback)
- Last-owner check and mutation happen inside the same transaction
- SECURITY DEFINER with `search_path = ''`, schema-qualified objects, restricted EXECUTE

### Limitations:
- Advisory locks are database-level; cannot be tested with mocked unit tests
- The TOCTOU window is eliminated at the database level, but this requires the migration to be applied
- Multi-store users with `LIMIT 1` without `ORDER BY` in store_members RLS remain a pre-existing limitation

---

## 6. Tests Added and Exact Results

### New test file: `apps/admin/tests/unit/tenant-isolation.test.ts` (16 tests)

| Test Group | Tests | Description |
|------------|-------|-------------|
| Commerce app_settings store_id | 4 | writeStoreSetting accepts store_id; readStoreSetting filters by store_id; getStore* functions accept storeId |
| Store settings actions pass store_id | 2 | saveStoreGeneralAction and saveStoreIntegrationsAction pass store_id to writeStoreSetting |
| Deterministic store resolution | 4 | verifyCallerStoreMembership returns null for non-member; returns store/role for valid member; update/remove reject invalid store_id |
| Atomic last-owner protection via RPC | 3 | Calls set_store_member_role_atomic RPC; calls remove_store_member_atomic RPC; handles RPC last-owner error |
| Cross-store settings access denial | 2 | saveStoreGeneralAction and saveStoreIntegrationsAction reject when caller is not member of target store |

### Total: 93 tests (77 existing + 16 new), all passing

### Test type classification:
- **Unit tests (mocked):** All 93 tests. Mock database clients, mock authorization, mock RPC calls.
- **Database concurrency tests:** NOT present — require real PostgreSQL with advisory lock support. Cannot be run without a live database.

---

## 7. Remaining Risks and Staging Prerequisites

### Remaining risks:

| Risk | Severity | Mitigation |
|------|----------|------------|
| Advisory lock concurrency not tested at database level | Medium | Requires staging validation with real PostgreSQL |
| Legacy app_settings rows have NULL store_id | Low | Not accessible via store-scoped RLS; application code passes store_id for new writes |
| Multi-store users with LIMIT 1 without ORDER BY in store_members RLS | Low | Pre-existing limitation; not introduced by this remediation |
| Platform app_settings key-based workspace matching (w.slug = key::text) | Medium | Pre-existing design; fragile if key naming convention changes |

### Prerequisites for staging validation:

1. Provide staging Supabase credentials (URLs and service-role keys) via secure channel
2. Take staging database backup
3. Apply all migrations in order (including the 4 new Phase 17.4 migrations)
4. Run E2E tests against staging (`npx playwright test`)
5. Verify cross-store isolation: Store A cannot read/modify/delete Store B settings
6. Verify last-owner protection under concurrent requests
7. Verify NULL-workspace audit log visibility is restricted to actor
8. Request production deployment approval after staging validation

**Do not deploy or apply migrations.**

---

## 8. Local Check Results

| Check | Command | Result |
|-------|---------|--------|
| TypeScript strict | `tsc --noEmit` | PASS (0 errors) |
| ESLint | `next lint` | PASS (0 warnings, 0 errors) |
| Vitest | `vitest run` | PASS (93/93) |
| Production build | `next build` | PASS (39 pages) |

---

**Passing unit tests alone must never qualify the project for deployment or migration execution. Database-level RLS verification requires staging credentials.**
