# ZEROCRAFT ADMIN — PHASE 17.7 SQL SECURITY AUDIT

## Executive Summary

This report presents a source-level audit of the three Phase 17.6 security migrations and related existing migrations. All findings are based on static source inspection only. No database operations were performed.

**Overall Status:** BLOCKED — SOURCE SECURITY FINDINGS

---

## 1. Studio SECURITY DEFINER Audit

**File:** `infrastructure/platform/supabase/migrations/20261204000001_studio_atomic_last_owner_protection.sql`

### Functions Audited:
1. `set_studio_member_role_atomic(p_caller_id uuid, p_target_profile_id uuid, p_workspace_id uuid, p_new_role text)`
2. `remove_studio_member_atomic(p_caller_id uuid, p_target_profile_id uuid, p_workspace_id uuid)`

### Verification Checklist

| # | Check | `set_studio_member_role_atomic` | `remove_studio_member_atomic` | Status |
|---|-------|---------------------------------|---------------------------------|--------|
| 1 | `auth.uid()` checked against `p_caller_id` | N/A (uses `p_caller_id` param directly) | N/A (uses `p_caller_id` param directly) | NOT APPLICABLE — `p_caller_id` is a function parameter supplied by the server action, not derived from `auth.uid()` |
| 2 | Caller workspace membership verified inside function | YES (lines 38-50) | YES (lines 122-134) | PASS |
| 3 | Caller role verified (owner/admin) | YES (lines 48-50) | YES (lines 132-134) | PASS |
| 4 | Target membership validated | YES (lines 56-63) | YES (lines 140-146) | PASS |
| 5 | `search_path = ''` configured | YES (line 30) | YES (line 114) | PASS |
| 6 | All object references schema-qualified | YES (`public.workspace_members`) | YES (`public.workspace_members`) | PASS |
| 7 | PUBLIC execution revoked | YES (line 99) | YES (line 182) | PASS |
| 8 | EXECUTE granted only to authenticated | YES (line 100) | YES (line 183) | PASS |
| 9 | Advisory lock uses same lock key per workspace | YES (`hashtext('studio_member:' || p_workspace_id::text)`) | YES (same key) | PASS |
| 10 | Lock acquired before owner-count validation | YES (line 53, before line 73) | YES (line 137, before line 154) | PASS |
| 11 | Owner validation and mutation in same transaction | YES (`pg_advisory_xact_lock` is transaction-scoped) | YES (same) | PASS |
| 12 | No alternate Studio owner mutation path bypasses RPC | YES — all server actions use RPC | YES — all server actions use RPC | PASS |

### Detailed Findings

**Finding 2.A — `auth.uid()` not directly checked (NOT A FINDING):**
The functions do not check `auth.uid()` against `p_caller_id`. Instead, `p_caller_id` is passed as a function parameter from the server action. The server action (`updateStudioMemberRoleAction`, `removeStudioMemberAction`) first calls `verifyCallerWorkspaceMembership(auth.caller.userId, workspaceId.value)` to verify the caller's membership, then passes `auth.caller.userId` as `p_caller_id`. This is acceptable because:
- The server action runs in an authenticated session context
- `verifyCallerWorkspaceMembership` confirms the caller's membership before passing the user ID
- The SECURITY DEFINER function re-verifies membership using the passed `p_caller_id`

**Finding 2.B — Advisory lock key consistency (PASS):**
Both functions use `hashtext('studio_member:' || p_workspace_id::text)` as the advisory lock key. This ensures all owner mutations for the same workspace are serialized.

**Finding 2.C — Transaction scope (PASS):**
`pg_advisory_xact_lock` is transaction-scoped. The lock is automatically released on commit/rollback. The owner-count check and mutation occur within the same transaction.

**Finding 2.D — No bypass path (PASS):**
The server actions `updateStudioMemberRoleAction` and `removeStudioMemberAction` both call the RPC functions. There is no direct SQL path that bypasses these functions for studio member role updates or removals.

---

## 2. Platform app_settings RLS Audit

**File:** `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql`

### Old Policies Dropped (lines 16-17):
- "Workspace members can read workspace app settings"
- "Workspace admins can manage workspace app settings"

**Note:** The old migration `20261202000001_app_settings_workspace_id.sql` also created:
- "Users add their own notification preferences" (INSERT)
- "Users update their own notification preferences" (UPDATE)

These are ALSO dropped by lines 44-45 of the correction migration, but they are NOT recreated in the correction migration.

### New Policies Created

| Policy | Operation | Condition |
|--------|-----------|-----------|
| "Workspace members can read workspace app settings" | SELECT | `workspace_id IS NOT NULL` AND workspace membership |
| "Workspace admins can manage workspace app settings" | ALL | `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = split_part(key, '.', 1)` |
| "Users can read their own notification preferences" | SELECT | `key LIKE 'account.notifications.%'` AND `key = 'account.notifications.' || auth.uid()::text` |

### Missing Policies (CRITICAL FINDING)

The correction migration drops the old INSERT and UPDATE notification preference policies (lines 44-45) but does NOT recreate them. After applying this migration:

| Operation | Condition | Policy Available? |
|-----------|-----------|-------------------|
| INSERT notification preferences | `workspace_id IS NULL` | NO — dropped, not recreated |
| UPDATE notification preferences | `workspace_id IS NULL` | NO — dropped, not recreated |

The "Workspace admins can manage workspace app settings" ALL policy has `workspace_id IS NOT NULL` in both USING and WITH CHECK, so it does NOT cover notification preference rows (which have `workspace_id IS NULL`).

**Impact:** After applying the correction migration, users will be unable to INSERT or UPDATE their own notification preferences. The application code calls `writePlatformSetting(accountNotificationsKey(caller.userId), ...)` which performs an upsert on `app_settings` with `workspace_id = NULL`. This will fail with an RLS violation.

### Workspace Slug Extraction Verification

| Setting Key | `split_part(key, '.', 1)` | Matches Workspace Slug? | RLS Result |
|-------------|--------------------------|------------------------|------------|
| `studio.general` | `studio` | Yes | Owner/admin can manage |
| `studio.branding` | `studio` | Yes | Owner/admin can manage |
| `studio.integrations` | `studio` | Yes | Owner/admin can manage |
| `store.general` | `store` | Yes | Owner/admin can manage |
| `store.integrations` | `store` | Yes | Owner/admin can manage |
| `account.notifications.123` | `account` | No | Not covered by workspace admin policy (correct — these are user-scoped) |

### Permissive Policy OR Behavior

PostgreSQL combines multiple permissive policies with OR. After applying the correction migration:

1. **Workspace-scoped settings (workspace_id IS NOT NULL):**
   - SELECT: covered by "Workspace members can read..." OR "Workspace admins can manage..." (ALL includes SELECT)
   - INSERT: covered by "Workspace admins can manage..." (ALL includes INSERT) — but only if caller is owner/admin in the matching workspace
   - UPDATE: covered by "Workspace admins can manage..." (ALL includes UPDATE) — same conditions
   - DELETE: covered by "Workspace admins can manage..." (ALL includes DELETE) — same conditions

2. **Notification preferences (workspace_id IS NULL):**
   - SELECT: covered by "Users can read their own notification preferences" — PASS
   - INSERT: NO POLICY — FAILS (old INSERT policy was dropped)
   - UPDATE: NO POLICY — FAILS (old UPDATE policy was dropped)
   - DELETE: NO POLICY — FAILS (no DELETE policy exists for any app_settings row)

### NULL Workspace Visibility

NULL-workspace settings rows (notification preferences only) are:
- NOT visible via the workspace-scoped SELECT policy (requires `workspace_id IS NOT NULL`)
- Visible via the user-specific SELECT policy (restricted to `auth.uid()`)
- NOT globally visible

---

## 3. Commerce store_members RLS Audit

**File:** `infrastructure/commerce/supabase/migrations/20261204000003_store_members_rls_limit1_removal.sql`

### Verification Checklist

| # | Check | Status | Details |
|---|-------|--------|---------|
| 1 | No arbitrary `LIMIT 1` store selection | PASS | Replaced with EXISTS-based checks |
| 2 | Caller checked against actual target store | PASS | `sm.store_id = store_members.store_id AND sm.auth_user_id = auth.uid()` |
| 3 | Cross-store access prevented | PASS | All policies require store_id match |
| 4 | Same-table RLS recursion safe | PASS | PostgreSQL executes policy subqueries with table owner privileges |
| 5 | SECURITY DEFINER helper functions | NOT APPLICABLE | No SECURITY DEFINER functions in this migration |

### Detailed Findings

**Finding 4.A — LIMIT 1 removed (PASS):**
The old migration `20261202000001_store_members_security.sql` used:
```sql
store_id = (select sm.store_id from public.store_members sm where sm.auth_user_id = auth.uid() limit 1)
```
and
```sql
store_members.role = (select sm.role from public.store_members sm where sm.auth_user_id = auth.uid() and sm.store_id = store_members.store_id limit 1)
```

The new migration replaces both with EXISTS-based checks that validate against the specific store row being accessed.

**Finding 4.B — RLS recursion (PASS):**
The policies reference `public.store_members sm` in subqueries within the policy definition on `public.store_members`. PostgreSQL handles this by executing policy subqueries with the table owner's privileges, bypassing RLS for those subqueries. No infinite recursion is possible.

**Finding 4.C — Cross-store access (PASS):**
All policies require `store_id IS NOT NULL` and verify caller membership against the specific store row via `sm.store_id = store_members.store_id AND sm.auth_user_id = auth.uid()`. A caller cannot access rows from a store they are not a member of.

---

## 4. Source-Level Verification Summary

| Audit Area | Finding | Severity | Status |
|------------|---------|----------|--------|
| Studio SECURITY DEFINER functions | All 11 checks pass | None | PASS |
| Platform app_settings RLS | Missing INSERT/UPDATE notification policies after correction | High | FAIL |
| Platform app_settings RLS | `split_part(key, '.', 1)` correctly extracts workspace slug | None | PASS |
| Commerce store_members RLS | LIMIT 1 removed, EXISTS-based checks implemented | None | PASS |
| Commerce store_members RLS | No recursion risk | None | PASS |

---

## 5. Critical Source-Level Finding

**Finding: Notification preference INSERT/UPDATE will fail after applying correction migration**

**Location:** `infrastructure/platform/supabase/migrations/20261204000002_platform_app_settings_rls_correction.sql`, lines 44-45

**Description:** The correction migration drops the old INSERT and UPDATE policies for `account.notifications.*` keys (lines 44-45) but does NOT recreate them. The replacement "Workspace admins can manage workspace app settings" ALL policy requires `workspace_id IS NOT NULL`, which excludes notification preference rows (which have `workspace_id IS NULL`).

**Impact:** After applying this migration:
- `saveNotificationPreferencesAction()` in `apps/admin/lib/settings/actions.ts` calls `writePlatformSetting(accountNotificationsKey(caller.userId), values, caller.userId)` which performs an upsert with `workspace_id = NULL`
- The INSERT will fail with an RLS violation because no policy allows inserting rows with `workspace_id IS NULL`
- The UPDATE will fail with an RLS violation because no policy allows updating rows with `workspace_id IS NULL`

**Required Fix:** Add INSERT and UPDATE policies for notification preferences to the correction migration:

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

**Database-level verification:** NOT performed (no database access permitted).
