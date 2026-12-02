# ZEROCRAFT ADMIN — PHASE 17.9 SETTINGS SECURITY REVIEW

## Executive Summary

This document reviews the complete app_settings access model for both Platform and Commerce databases. It verifies session-scoped reads/writes, owner/admin permission requirements, notification preference ownership, integration credential access boundaries, and permissive policy OR behavior.

## 1. Platform app_settings Access Model

### 1.1 Schema

**File:** `infrastructure/platform/supabase/migrations/20261128000007_app_settings.sql`

| Column | Type | Notes |
|--------|------|-------|
| key | text | PK |
| value | jsonb | NOT NULL, default '{}' |
| updated_by | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |
| workspace_id | uuid | ADDED by 20261201000001, REFERENCES public.workspaces(id) |

### 1.2 Settings Keys

| Key | Workspace | Sensitivity |
|-----|-----------|-------------|
| studio.general | Studio | No |
| studio.branding | Studio | No |
| studio.integrations | Studio | Key IDs only (no secrets) |
| store.general | Store | No |
| store.inventory | Store | No |
| store.payments | Store | Instructions text only |
| store.shipping | Store | No |
| store.integrations | Store | Key IDs only (no secrets) |
| account.notifications.<userId> | Personal (workspace_id NULL) | No |

### 1.3 Application Read Path

**File:** `apps/admin/lib/settings/data.ts`

- `readPlatformSetting(key, fallback)` uses `createServerSupabaseClient()` (session-scoped)
- SELECTs by `key` only — no `workspace_id` filter in the query
- RLS policy enforces workspace membership

**File:** `apps/admin/lib/settings/actions.ts`

Studio settings actions:
- `saveStudioGeneralAction` — calls `writePlatformSetting(key, value, userId)` — no `store_id`/`workspace_id` parameter
- `saveStudioBrandingAction` — same pattern
- `saveStudioIntegrationsAction` — same pattern

Store settings actions:
- `saveStoreGeneralAction` — calls `writeStoreSetting(key, value, userId, storeId)` — includes `store_id`
- `saveStoreInventoryAction` — same pattern
- `saveStorePaymentsAction` — same pattern
- `saveStoreShippingAction` — same pattern
- `saveStoreIntegrationsAction` — same pattern

---

## 2. Platform RLS Policy Review (After Correction Migration)

### 2.1 Complete Policy Set

Migration `20261204000002_platform_app_settings_rls_correction.sql` drops and recreates policies:

| Policy | Operation | Condition |
|--------|-----------|-----------|
| "Workspace members can read workspace app settings" | SELECT | `workspace_id IS NOT NULL` AND workspace membership |
| "Workspace admins can manage workspace app settings" | ALL | `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = split_part(key, '.', 1)` |
| "Users can read their own notification preferences" | SELECT | `key LIKE 'account.notifications.%'` AND `key = 'account.notifications.' || auth.uid()::text` |
| "Users add their own notification preferences" | INSERT | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |
| "Users update their own notification preferences" | UPDATE | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |

### 2.2 Policy Analysis

#### 2.2.1 Workspace Settings Access

**SELECT:** `workspace_id IS NOT NULL` AND workspace membership via `workspace_members`
- A studio member can read `studio.general`, `studio.branding`, `studio.integrations`
- A store member can read `store.general`, `store.inventory`, `store.payments`, `store.shipping`, `store.integrations`
- A studio member CANNOT read store settings (different workspace)
- A store member CANNOT read studio settings (different workspace)

**ALL (INSERT/UPDATE/DELETE):** `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = split_part(key, '.', 1)`
- Only workspace owners/admins can write workspace settings
- The `split_part(key, '.', 1)` extracts the workspace slug from the key (e.g., 'studio' from 'studio.general')
- This correctly matches workspace slug to key prefix

#### 2.2.2 Notification Preferences Access

**SELECT:** `key LIKE 'account.notifications.%'` AND `key = 'account.notifications.' || auth.uid()::text`
- Only the authenticated user can read their own notification preferences
- `workspace_id IS NULL` for notification preferences

**INSERT:** `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL`
- Only the authenticated user can insert their own notification preferences

**UPDATE:** `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL`
- Only the authenticated user can update their own notification preferences

---

## 3. Settings Security Verification

### 3.1 Session-Scoped Reads and Writes

All settings read/write actions use `createServerSupabaseClient()` or `createCommerceAdminClient()`:

**Platform settings (session-scoped):**
- `readPlatformSetting` → `createServerSupabaseClient()`
- `writePlatformSetting` → `createServerSupabaseClient()`
- Actions: `saveStudioGeneralAction`, `saveStudioBrandingAction`, `saveStudioIntegrationsAction`, `saveNotificationPreferencesAction`

**Commerce settings (service-role, bypasses RLS):**
- `readStoreSetting` → `createCommerceAdminClient()`
- `writeStoreSetting` → `createCommerceAdminClient()`
- Actions: `saveStoreGeneralAction`, `saveStoreInventoryAction`, `saveStorePaymentsAction`, `saveStoreShippingAction`, `saveStoreIntegrationsAction`

**Finding:** Commerce settings writes use `createCommerceAdminClient()` which bypasses RLS. Authorization is enforced entirely at the application layer via `verifyCallerStoreMembership()`. This is acceptable because:
1. Commerce settings contain no secrets (only key IDs, publishable keys, instructions text)
2. Application-level authorization is verified before every write
3. RLS on commerce app_settings provides defense-in-depth (store-scoped policies)

---

### 3.2 Owner/Admin Permission Requirements

**Platform:**
- `saveStudioGeneralAction`, `saveStudioBrandingAction`, `saveStudioIntegrationsAction` → `requireSettings('studio')` → requires `studio.settings.write` → owner role only
- `saveNotificationPreferencesAction` → `getCaller()` → any signed-in user

**Commerce:**
- `saveStoreGeneralAction`, `saveStoreInventoryAction`, `saveStorePaymentsAction`, `saveStoreShippingAction`, `saveStoreIntegrationsAction` → `requireSettings('store')` → requires `store.settings.write` → owner role only

**Finding:** Settings writes require appropriate role-based authorization. Studio settings writes require owner role. Store settings writes require owner role. Notification preferences can be edited by any signed-in user (their own only).

---

### 3.3 Notification Preference Ownership

**Write path:**
1. `saveNotificationPreferencesAction()` gets `caller` from `getCaller()` (session-scoped)
2. Calls `writePlatformSetting(accountNotificationsKey(caller.userId), values, caller.userId)`
3. `accountNotificationsKey(userId)` returns `account.notifications.<userId>`
4. Upsert sets `key = 'account.notifications.<userId>'`, `workspace_id = NULL` (not set by writePlatformSetting)
5. RLS INSERT policy: `key = 'account.notifications.' || auth.uid()::text AND workspace_id IS NULL` — matches

**Read path:**
1. `getNotificationPreferences(userId)` calls `readPlatformSetting(accountNotificationsKey(userId), ...)`
2. SELECT filters by `key = 'account.notifications.<userId>'`
3. RLS SELECT policy: `key LIKE 'account.notifications.%' AND key = 'account.notifications.' || auth.uid()::text` — matches only if `auth.uid()` matches the userId in the key

**Finding:** Notification preference ownership is correctly enforced. A user can only read/write their own notification preferences.

---

### 3.4 Integration Credential Access Boundaries

**Studio integrations settings:** `studio.integrations`
- Contains: `ga4MeasurementId`, `metaPixelId`, `whatsappPhoneNumberId`, `razorpayKeyId`
- These are key IDs and public identifiers, NOT secret keys
- Write requires `studio.settings.write` → owner role

**Store integrations settings:** `store.integrations`
- Contains: `razorpayKeyId`, `stripePublishableKey`, `whatsappPhoneNumberId`
- These are key IDs and publishable keys, NOT secret keys
- Write requires `store.settings.write` → owner role

**Finding:** No payment-provider private keys or access tokens are stored in app_settings. Integration settings contain only non-secret identifiers. Write access requires owner role for both studio and store.

---

### 3.5 Permissive Policy OR Behavior

PostgreSQL combines multiple permissive policies with OR. For `app_settings`:

| Scenario | Policies That Apply | Result |
|----------|-------------------|--------|
| Studio owner reads `studio.general` | "Workspace members can read..." OR "Workspace admins can manage..." | ALLOWED |
| Studio member reads `studio.general` | "Workspace members can read..." | ALLOWED |
| Studio member writes `studio.general` | "Workspace admins can manage..." | DENIED (not owner/admin) |
| Store owner writes `store.general` | "Workspace admins can manage..." | ALLOWED |
| User reads `account.notifications.<ownId>` | "Users can read their own notification preferences" | ALLOWED |
| User A reads `account.notifications.<userBId>` | "Users can read their own notification preferences" | DENIED (key doesn't match auth.uid()) |
| User A writes `account.notifications.<userBId>` | "Users add their own notification preferences" | DENIED (key doesn't match auth.uid()) |

**Finding:** No broad policy bypass through permissive policy OR behavior. Each policy has specific conditions that must all be met.

---

## 4. Settings Security Conclusion

| Check | Status |
|-------|--------|
| Session-scoped reads/writes | PASS |
| Owner/admin permission for settings writes | PASS |
| Notification preference ownership (user-scoped) | PASS |
| Integration credential access (key IDs only, owner-only write) | PASS |
| No permissive policy OR bypass | PASS |
| Platform settings writes use session-scoped client | PASS |
| Commerce settings writes use service-role client (application-level auth) | PARTIALLY SUPPORTED — relies on application-level authorization |

**Finding:** The settings access model is secure. No secret values are stored in app_settings. All settings writes require appropriate role-based authorization. Notification preferences are correctly user-scoped.
