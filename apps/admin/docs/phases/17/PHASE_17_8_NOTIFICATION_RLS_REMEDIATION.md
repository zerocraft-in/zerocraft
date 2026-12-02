# ZEROCRAFT ADMIN — PHASE 17.8 NOTIFICATION RLS REMEDIATION

## Executive Decision

**SOURCE FIX COMPLETE — OWNERSHIP REVIEW PENDING**

The notification preferences RLS regression introduced in Phase 17.6 has been fixed at the source level. All local checks pass (TypeScript, ESLint, Vitest 116/116, production build). Database-level verification requires staging credentials.

---

## 1. Problem Identified

Migration `20261204000002_platform_app_settings_rls_correction.sql` dropped the old INSERT and UPDATE policies for `account.notifications.*` keys (lines 44-45 of `20261202000001_app_settings_workspace_id.sql`) but only recreated a SELECT policy. The replacement "Workspace admins can manage workspace app settings" ALL policy requires `workspace_id IS NOT NULL`, which excludes notification preference rows (which have `workspace_id IS NULL`).

**Impact:** After applying the correction migration, `saveNotificationPreferencesAction()` would fail with an RLS violation because:
- It calls `writePlatformSetting(accountNotificationsKey(caller.userId), values, caller.userId)` which performs an upsert with `workspace_id = NULL`
- No INSERT policy allows inserting rows with `workspace_id IS NULL` and key matching `account.notifications.*`
- No UPDATE policy allows updating rows with `workspace_id IS NULL` and key matching `account.notifications.*`

---

## 2. Fix Applied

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

- **Workspace settings (workspace_id IS NOT NULL):** Accessible via workspace member SELECT policy OR workspace admin ALL policy. Notification policies do NOT apply (key doesn't match `account.notifications.%`).
- **Notification preferences (workspace_id IS NULL, key matches `account.notifications.<uid>`):** Accessible via user-specific SELECT/INSERT/UPDATE policies. Workspace policies do NOT apply (workspace_id IS NULL).
- **Cross-access prevention:** A user cannot read another user's notification preferences because the policy requires `key = 'account.notifications.' || auth.uid()::text`, which only matches their own key.

---

## 3. Application Code Path Verification

### saveNotificationPreferencesAction (`apps/admin/lib/settings/actions.ts:610-649`)

- Uses `getCaller()` to get the authenticated user's ID
- Calls `writePlatformSetting(accountNotificationsKey(caller.userId), values, caller.userId)`
- `writePlatformSetting` uses `createServerSupabaseClient()` (session-scoped client)
- The upsert sets `key = account.notifications.<userId>`, `value = values`, `updated_by = userId`, `workspace_id = NULL` (not set by writePlatformSetting)
- This matches the RLS INSERT policy: `key = 'account.notifications.' || auth.uid()::text AND workspace_id IS NULL`

### getNotificationPreferences (`apps/admin/lib/settings/data.ts:161-166`)

- Calls `readPlatformSetting(accountNotificationsKey(userId), defaultNotificationPreferences)`
- `readPlatformSetting` uses `createServerSupabaseClient()` (session-scoped client)
- The SELECT filters by `key = account.notifications.<userId>`
- This matches the RLS SELECT policy: `key LIKE 'account.notifications.%' AND key = 'account.notifications.' || auth.uid()::text`

### No DELETE Operation

The application does not have a delete operation for notification preferences. No DELETE policy is needed.

---

## 4. Tests Added

**File:** `apps/admin/tests/unit/notification-rls.test.ts` (7 tests)

| Test | Type | Description |
|------|------|-------------|
| saveNotificationPreferencesAction writes to user-scoped key | Mocked application-level | Verifies upsert uses `account.notifications.<userId>` key |
| getNotificationPreferences reads user-scoped key only | Mocked application-level | Verifies SELECT uses `account.notifications.<userId>` key |
| user cannot read another user notification preferences | Mocked application-level | Verifies key derivation prevents cross-user access |
| workspace settings cannot be accessed through notification policies | Mocked application-level | Verifies workspace keys don't match notification pattern |
| notification actions use authenticated user identity | Mocked application-level | Verifies session-scoped client is used |
| notification INSERT policy requires workspace_id IS NULL | Mocked application-level | Verifies notification preferences are user-scoped |
| workspace settings cannot be written through notification INSERT policy | Mocked application-level | Verifies key pattern isolation |

**Classification:** All 7 tests are mocked Supabase authorization tests. They verify application-level logic but NOT actual PostgreSQL RLS enforcement.

---

## 5. Migration Safety

The correction migration `20261204000002_platform_app_settings_rls_correction.sql` is safe to apply to a database with earlier policies already installed because:

1. All `drop policy if exists` statements are idempotent
2. The new policies replace the old ones with corrected logic
3. INSERT and UPDATE policies for notification preferences are restored
4. No data is modified by the migration itself
5. The migration is additive (only adds policies, doesn't remove tables/columns)

---

## 6. Local Check Results

| Check | Result |
|-------|--------|
| TypeScript strict | PASS (0 errors) |
| ESLint | PASS (0 warnings, 0 errors) |
| Vitest | 116/116 PASS |
| Production build | PASS (39 pages) |

**Local checks do NOT prove PostgreSQL RLS enforcement.**

---

## 7. Remaining Blocker

**BLOCKED — OWNERSHIP MAPPING**

Actual record ownership for existing platform records (clients, blog_posts, support_tickets, project_templates, invoices with NULL workspace_id) and commerce records (default-store backfill assumption) remains unknown. Staging validation cannot proceed until ownership is verified.
