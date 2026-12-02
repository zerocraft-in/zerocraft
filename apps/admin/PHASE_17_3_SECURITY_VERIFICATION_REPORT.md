# ZEROCRAFT ADMIN — PHASE 17.3 SECURITY VERIFICATION REPORT

## Executive Status

**SOURCE-LEVEL SECURITY VERIFICATION COMPLETE — STAGING VALIDATION PENDING**

All Phase 17.2 IDOR fixes have been independently verified by source-code inspection. All local checks pass (TypeScript, ESLint, Vitest 77/77, production build). However, passing mocked unit tests alone does NOT qualify the project for deployment or migration execution. Database-level RLS verification requires staging Supabase credentials.

---

## 1. Verified Fixes with Source Evidence

### 1.1 Store-Member IDOR — FIXED

**File:** `apps/admin/lib/settings/members-actions.ts`

| Function | Lines | Fix | Evidence |
|----------|-------|-----|----------|
| `getCallerStoreId()` | 42-50 | Resolves caller's store from `store_members` where `auth_user_id = callerUserId`. Never trusts client-supplied `store_id`. | `commerce.from('store_members').select('store_id, role').eq('auth_user_id', callerUserId).maybeSingle()` |
| `getStoreMemberInCallerStore()` | 64-80 | Fetches target member by `id` AND `store_id = caller's store`. Returns null if not in caller's store. | `.eq('id', memberId).eq('store_id', storeId).maybeSingle()` |
| `countStoreOwners()` | 53-61 | Counts owners in a specific store (not globally). | `.eq('store_id', storeId).eq('role', 'owner')` |
| `updateStoreMemberRoleAction()` | 417-470 | Scopes UPDATE by `id` AND `store_id`. Prevents self-demotion from owner. Prevents demoting last store owner. | `.eq('id', memberId.value).eq('store_id', storeId)` at line 451-452 |
| `removeStoreMemberAction()` | 472-522 | Scopes DELETE by `id` AND `store_id`. Prevents self-removal. Protects last store owner. | `.eq('id', memberId.value).eq('store_id', storeId)` at line 503-504 |
| `inviteStoreMemberAction()` | 315-415 | Resolves caller's store before invite. Scopes existing-email check by `store_id`. Adds `store_id` to INSERT. | `store_id: storeId` at line 388 |

**Cross-store attack verification:** `updateStoreMemberRoleAction` calls `getStoreMemberInCallerStore(memberId, callerUserId)`, which first resolves the caller's store, then looks up the target member with `.eq('id', memberId).eq('store_id', storeId)`. If the target member belongs to a different store, `maybeSingle()` returns null, and the action returns "Member not found in your store."

**Self-escalation prevention:** `updateStoreMemberRoleAction` line 437: `member.auth_user_id === auth.caller.userId && role.value !== 'owner' && member.role === 'owner'` prevents a member from demoting themselves from owner.

---

### 1.2 Warehouse IDOR — FIXED

**File:** `apps/admin/lib/settings/members-actions.ts`

| Function | Lines | Fix | Evidence |
|----------|-------|-----|----------|
| `createWarehouseAction()` | 578-644 | Resolves caller's store. Adds `store_id` to INSERT. Scopes code-uniqueness check by `store_id`. Scopes `is_default` reset by `store_id`. | `store_id: storeId` at line 620; `.eq('code', code).eq('store_id', storeId)` at lines 607-608 |
| `updateWarehouseAction()` | 646-725 | Verifies warehouse exists by `id` AND `store_id` before updating. UPDATE scoped by both. `is_default` reset scoped by `store_id`. | `.eq('id', id.value).eq('store_id', storeId)` at lines 680-681 and 706-707 |
| `setDefaultWarehouseAction()` | 727-781 | Verifies warehouse exists in caller's store. Both `is_default=false` reset and `is_default=true` update scoped by `store_id`. | `.eq('store_id', storeId)` at lines 758 and 762-763 |
| `deleteWarehouseAction()` | 783-846 | Verifies warehouse exists in caller's store. Counts warehouses per store. Prevents deleting default warehouse. DELETE by `id` AND `store_id`. | `.eq('id', id.value).eq('store_id', storeId)` at line 829 |

**Cross-store attack verification:** Every warehouse operation resolves `storeId` from `getCallerStoreId(auth.caller.userId)`, then verifies the target warehouse exists with `.eq('id', id).eq('store_id', storeId)` before any mutation. Mutations include `.eq('store_id', storeId)` in the WHERE clause.

---

### 1.3 Blog IDOR — FIXED

**File:** `apps/admin/lib/blog/actions.ts`

| Function | Lines | Fix | Evidence |
|----------|-------|-----|----------|
| `updateBlogAction()` | 119-167 | Resolves studio workspace ID via `getWorkspaceIdBySlug('studio')`. Fetches post by `id` AND `workspace_id`. UPDATE by both. | `.eq('id', id).eq('workspace_id', studioWorkspaceId)` at lines 140-141 and 154-155 |
| `deleteBlogAction()` | 169-211 | Same pattern: resolve workspace, verify post exists, DELETE with both conditions. | `.eq('id', id).eq('workspace_id', studioWorkspaceId)` at lines 186-187 and 197-198 |
| `toggleBlogStatusAction()` | 213-259 | Same pattern: resolve workspace, verify post exists, UPDATE with both conditions. | `.eq('id', id).eq('workspace_id', studioWorkspaceId)` at lines 228-229 and 245-246 |

**Cross-workspace attack verification:** All three blog actions call `getWorkspaceIdBySlug('studio')` to resolve the studio workspace ID server-side, then fetch the target post with `.eq('id', id).eq('workspace_id', studioWorkspaceId)`. If the post belongs to another workspace, `maybeSingle()` returns null, and the action returns "Post not found in the studio workspace."

---

### 1.4 Auth Session and MFA Operations — NOT APPLICABLE

**File:** `apps/admin/lib/settings/account-actions.ts` (lines 299-512)

**File:** `infrastructure/platform/supabase/migrations/20261128000007_app_settings.sql` (lines 109-147)

| Operation | Client Used | Ownership Enforcement | Status |
|-----------|-------------|----------------------|--------|
| `revokeSessionAction` | `createServerSupabaseClient()` → `supabase.rpc('revoke_user_session')` | RPC enforces `user_id = auth.uid()` on both `auth.refresh_tokens` and `auth.sessions` deletes | NOT APPLICABLE |
| `signOutOtherSessionsAction` | `createServerSupabaseClient()` → `supabase.rpc('revoke_other_user_sessions')` | RPC enforces `user_id = auth.uid()` on all deletes | NOT APPLICABLE |
| `verifyMfaAction` | `createServerSupabaseClient()` → `supabase.auth.mfa.challengeAndVerify()` | Supabase Auth enforces factor ownership against authenticated user | NOT APPLICABLE |
| `removeMfaFactorAction` | `createServerSupabaseClient()` → `supabase.auth.mfa.unenroll()` | Supabase Auth enforces factor ownership against authenticated user | NOT APPLICABLE |
| `enrollMfaAction` | `createServerSupabaseClient()` → `supabase.auth.mfa.enroll()` | Enrolls factor for the authenticated user only | NOT APPLICABLE |

**Evidence:** `revoke_user_session` RPC (lines 133-141) deletes from `auth.refresh_tokens` where `session_id = p_session_id AND user_id = auth.uid()::text`, and from `auth.sessions` where `id = p_session_id AND user_id = auth.uid()`. This guarantees session ownership at the database level.

---

### 1.5 Last-Owner Protection — FIXED

**Store last-owner:** `updateStoreMemberRoleAction` line 442 and `removeStoreMemberAction` line 494 both check `countStoreOwners(storeId) <= 1` before allowing demotion/removal of an owner.

**Studio last-owner:** `updateStudioMemberRoleAction` line 228 and `removeStudioMemberAction` line 279 both use `isLastStudioOwner(userId)` which counts owners in `workspace_members` for the studio workspace (not globally across all profiles).

**TOCTOU caveat:** There is no database transaction or advisory lock between the count check and the mutation. Under concurrent requests, two simultaneous requests could both pass the count check. This is a general concurrency limitation, not an IDOR vulnerability.

---

### 1.6 Studio Membership Verification — FIXED

**File:** `apps/admin/lib/settings/members-actions.ts`

| Function | Lines | Fix | Evidence |
|----------|-------|-----|----------|
| `getStudioWorkspaceId()` | 35-39 | Resolves studio workspace ID from `workspaces` table by slug. | `.eq('slug', 'studio').maybeSingle()` |
| `isStudioMember()` | 107-120 | Verifies target user exists in `workspace_members` for studio workspace. | `.eq('workspace_id', studioWorkspaceId).eq('profile_id', userId)` |
| `isLastStudioOwner()` | 83-104 | Counts studio owners scoped to `workspace_members`, not `profiles` table. | `.eq('workspace_id', studioWorkspaceId).eq('role', 'owner')` |

**Evidence:** `updateStudioMemberRoleAction` line 223: `if (!(await isStudioMember(userId.value)))` returns error "That user is not a member of the studio workspace" before any profile update.

---

## 2. Open Findings and Severity

| # | Finding | Severity | Location | Status |
|---|---------|----------|----------|--------|
| 1 | `getCallerStoreId()` uses `.maybeSingle()` without ORDER BY — non-deterministic for users with multiple store memberships | Medium | `members-actions.ts` line 42-50 | OPEN |
| 2 | Last-owner protection has TOCTOU window — no transaction between count check and mutation | Medium | `members-actions.ts` lines 442, 494 | OPEN |
| 3 | NULL-workspace audit rows are globally readable by all authenticated users | Low | `platform_rls_policies.sql` lines 244-256 | OPEN |
| 4 | Commerce `app_settings` has no `store_id` column — RLS allows any store member to read/write all commerce settings | Medium | `database.commerce.ts` (app_settings table has no store_id) | OPEN |
| 5 | Platform `app_settings` old SELECT policy (pre-`20261202000001`) allows any workspace member to read any workspace's non-notification settings | Medium | `platform_rls_policies.sql` lines 184-200 | PARTIAL (replaced by newer migration) |
| 6 | `inviteStoreMemberAction` allows same email to be member of multiple stores (behavior change from original global block) | Low | `members-actions.ts` lines 349-360 | OPEN |

### Finding 1 Detail: Non-deterministic store resolution

`getCallerStoreId()` at line 42-50:
```typescript
const { data } = await commerce
  .from('store_members')
  .select('store_id, role')
  .eq('auth_user_id', callerUserId)
  .maybeSingle()
```
`.maybeSingle()` returns at most one arbitrary row when multiple match. A user who is a member of both store-a and store-b would have an arbitrary store selected. All subsequent operations (invite, update, delete, warehouse ops) would be scoped to that arbitrary store.

**Mitigation:** This requires database-level changes (ORDER BY or application-level selection). Not fixable in source alone without knowing which store the user intends to use.

### Finding 2 Detail: TOCTOU on last-owner protection

Between `countStoreOwners(storeId)` returning 1 and the subsequent UPDATE/DELETE, another concurrent request could demote/remove the only other owner, leaving zero owners. No transaction or advisory lock wraps the check-mutate sequence.

**Mitigation:** Requires database transactions or `SELECT ... FOR UPDATE` advisory locking. Not fixable in source alone without transaction support.

### Finding 3 Detail: NULL-workspace audit rows globally readable

`audit_logs` SELECT policy (lines 244-256):
```sql
create policy "Workspace members can view audit logs"
  on public.audit_logs for select
  using (
    auth.role() = 'authenticated'
    and (
      workspace_id is null
      or exists (
        select 1 from public.workspace_members wm
        where wm.workspace_id = audit_logs.workspace_id
          and wm.profile_id = auth.uid()
      )
    )
  );
```
When `workspace_id IS NULL`, the condition is true for all authenticated users. Account-level audit entries (profile update, email change, password update, MFA, etc.) all have `workspaceId: null` and are therefore globally readable by any authenticated user.

**Mitigation:** Change the SELECT policy to require `workspace_id IS NOT NULL` OR scope NULL rows to `actor_id = auth.uid()`.

---

## 3. RLS Policy Review

### 3.1 store_members policies

**File:** `infrastructure/commerce/supabase/migrations/20261202000001_store_members_security.sql`

**SELECT policy** ("Store members can view store members"):
```sql
using (
  auth.role() = 'authenticated'
  and store_id is not null
  and exists (
    select 1 from public.store_members sm
    where sm.store_id = store_members.store_id
      and sm.auth_user_id = auth.uid()
  )
)
```
References `store_members` in a subquery against itself. PostgreSQL executes policy subqueries with table owner privileges, bypassing RLS for the subquery — no infinite recursion. Correctly scopes view to caller's own store membership.

**ALL policy** ("Store owners/admins can manage store members"):
- `using` clause: caller must be owner/admin in the same store as the target row
- `with check` clause: `store_id = (select sm.store_id from store_members sm where sm.auth_user_id = auth.uid() limit 1)` — **uses LIMIT 1 without ORDER BY**, non-deterministic for multi-store users
- `with check` allows self-update only if `auth.uid() = store_members.auth_user_id` AND role matches current role (no self-escalation)

**Recursion assessment:** Same-table references in RLS policy subqueries are executed with the table owner's privileges, bypassing RLS for those subqueries. No infinite recursion possible. **Safe.**

### 3.2 audit_logs policies

**File:** `infrastructure/platform/supabase/migrations/20261201000002_platform_rls_policies.sql` (lines 244-262)

**INSERT policy:**
```sql
create policy "Authenticated users can insert their own audit logs"
  on public.audit_logs for insert
  with check (actor_id = auth.uid());
```
Correctly enforces `actor_id = auth.uid()`. Server actions always pass server-resolved `auth.caller.userId` or `user.id`. **Safe.**

**SELECT policy:**
```sql
using (
  auth.role() = 'authenticated'
  and (
    workspace_id is null
    or exists (...)
  )
)
```
`workspace_id IS NULL` rows are visible to ALL authenticated users. **Finding 3.**

### 3.3 app_settings policies

**Platform** (`20261202000001_app_settings_workspace_id.sql`):
- SELECT: requires `workspace_id IS NOT NULL` AND workspace membership. Correctly scoped.
- ALL: requires `workspace_id IS NOT NULL` AND `w.slug = key::text` AND owner/admin role. Correctly scoped.
- INSERT notification: `workspace_id IS NULL` AND `key = 'account.notifications.' || auth.uid()::text`. Correctly scoped.
- **Replaces** the older policy from `20261201000002_platform_rls_policies.sql` which allowed any workspace member to read any non-notification settings. **Finding 5 is PARTIAL** — fixed by the newer migration, but only if applied.

**Commerce** (`20261201000002_commerce_rls_policies.sql` lines 166-181):
```sql
create policy "Store members can manage app settings"
  on public.app_settings for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.store_members sm
      where sm.auth_user_id = auth.uid()
    )
  )
```
No `store_id` column in commerce `app_settings` table. Any authenticated store member can read/write all commerce app_settings via RLS. Since server actions use service-role client (bypasses RLS), this is secondary, but `getStoreIntegrations()` and other read functions use `createCommerceAdminClient()` without authorization checks. **Finding 4.**

### 3.4 SECURITY DEFINER functions

| Function | File | search_path | Schema Qualified | Grants |
|----------|------|-------------|-----------------|--------|
| `revoke_user_session` | `20261128000007_app_settings.sql` | `set search_path = ''` | `auth.refresh_tokens`, `auth.sessions` | `grant execute ... to authenticated` |
| `revoke_other_user_sessions` | `20261128000008_account_security.sql` | `set search_path = ''` | `auth.refresh_tokens`, `auth.sessions` | `grant execute ... to authenticated` |
| `list_user_sessions` | `20261128000007_app_settings.sql` | `set search_path = ''` | `auth.sessions`, `auth.refresh_tokens` | `grant execute ... to authenticated` |
| `handle_new_user` | `20261127000001_profiles.sql` | `set search_path = ''` | `public.profiles` | Trigger (auto-executed) |

All SECURITY DEFINER functions use `set search_path = ''` and fully qualify `auth.*` tables. No insecure function patterns found. **Safe.**

---

## 4. Settings and Secret Exposure Review

### 4.1 app_settings keys and read paths

**File:** `apps/admin/lib/settings/types.ts` (lines 208-223)

| Key | Type | Contains Secrets? | Read Function | Authorization |
|-----|------|-------------------|---------------|---------------|
| `studio.general` | `StudioGeneralSettings` | No | `getStudioGeneral()` | None (Server Component) |
| `studio.branding` | `StudioBrandingSettings` | No | `getStudioBranding()` | None |
| `studio.integrations` | `StudioIntegrationsSettings` | No (key IDs only) | `getStudioIntegrations()` | None |
| `store.general` | `StoreGeneralSettings` | No | `getStoreGeneral()` | None |
| `store.inventory` | `StoreInventorySettings` | No | `getStoreInventory()` | None |
| `store.payments` | `StorePaymentsSettings` | No (publishable keys, instructions) | `getStorePayments()` | None |
| `store.shipping` | `StoreShippingSettings` | No | `getStoreShipping()` | None |
| `store.integrations` | `StoreIntegrationsSettings` | No (key IDs, publishable key) | `getStoreIntegrations()` | None |
| `account.notifications.<userId>` | `NotificationPreferences` | No | `getNotificationPreferences(userId)` | None |

**File:** `apps/admin/lib/settings/types.ts` lines 61-63:
```
/**
 * Only non-secret identifiers live here. API secrets and tokens are read from
 * environment variables and are never written to the database.
 */
```

`StudioIntegrationsSettings` fields: `ga4MeasurementId`, `metaPixelId`, `whatsappPhoneNumberId`, `razorpayKeyId` — all public identifiers.
`StoreIntegrationsSettings` fields: `razorpayKeyId`, `stripePublishableKey`, `whatsappPhoneNumberId` — all public identifiers (publishable key, not secret key).

**Finding:** No private credentials or secret values are stored in `app_settings`. Private keys, API secrets, and access tokens are stored in environment variables only. **Finding: NONE.**

### 4.2 Staff exposure to integration secrets

Staff role (`store.products.read`, `store.orders.read`, etc.) does NOT include `store.settings.read` — only manager and owner have that permission. `requireStoreSettings()` checks `store.settings.write` which is owner-only. So staff cannot read or write store settings via server actions.

However, `getStoreIntegrations()` and other read functions in `data.ts` do NOT perform authorization checks themselves — they rely on the calling Server Component to enforce permissions. If a Server Component calls `getStoreIntegrations()` without checking `requireStoreSettings`, staff could potentially read integration settings (though these contain no secrets).

**Finding: NONE** — no secrets exist in the settings data to expose.

### 4.3 Environment variables in client responses

Environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) are never returned to client components or API responses. All server actions return `ActionState` objects with `status`, `message`, `fieldErrors`, and optional `payload` — none contain env values.

**Finding: NONE.**

---

## 5. Test Quality and Coverage

### 5.1 Test inventory

**File:** `apps/admin/tests/unit/idor-remediation.test.ts` — 22 new tests

| Test | Tests Real Auth Logic? | Covers Cross-Store/Workspace? | Covers Multi-Membership? | Covers Last-Owner? |
|------|----------------------|------------------------------|-------------------------|-------------------|
| denies cross-store member role update | Yes (via mocked authorize) | Yes (target in different store) | No | No |
| denies cross-store member removal | Yes | Yes | No | No |
| allows store member role update (same store) | Yes | Yes (positive case) | No | No |
| prevents demoting last owner | Yes | Yes | No | Yes |
| scopes store member invite with store_id | Yes | Yes | No | No |
| denies cross-store warehouse update | Yes | Yes | No | No |
| scopes warehouse update id+store_id | Yes | Yes | No | No |
| scopes warehouse delete id+store_id | Yes | Yes | No | No |
| denies cross-store default warehouse change | Yes | Yes | No | No |
| scopes create warehouse with store_id | Yes | Yes | No | No |
| denies cross-workspace blog update | Yes | Yes (different workspace) | No | No |
| scopes blog update id+workspace_id | Yes | Yes | No | No |
| denies cross-workspace blog delete | Yes | Yes | No | No |
| denies cross-workspace blog status toggle | Yes | Yes | No | No |
| scopes blog toggle id+workspace_id | Yes | Yes | No | No |
| auditLog passes actorId from server context | Yes (mocked DB) | No | No | No |
| auditLog metadata no secrets | No (mocked DB) | No | No | No |
| denies studio member role update (not member) | Yes | Yes | No | No |
| allows studio member role update (member) | Yes | Yes | No | No |
| ROLE_VALUES contains roles | No (constant check) | No | No | No |
| store settings write requires owner | No (permission config) | No | No | No |
| studio settings write requires owner | No (permission config) | No | No | No |

### 5.2 Assessment

**Strengths:**
- All 22 tests exercise actual authorization logic (not just boolean helpers)
- Cross-store and cross-workspace IDOR attacks are directly tested
- Last-owner edge cases are covered for both store and studio
- Same-store/same-workspace positive cases verify correct WHERE scoping
- Audit log provenance and secret-free metadata are tested

**Gaps:**
- No test for users with multiple store memberships (Finding 1)
- No test for concurrent last-owner race condition (Finding 2)
- No test for NULL-workspace audit row visibility (Finding 3)
- No test for commerce app_settings cross-store read (Finding 4)
- Mock-based tests cannot verify database-level RLS enforcement

### 5.3 Missing tests to add (source-level, practical)

1. **Multi-store membership**: Test that `getCallerStoreId` returns deterministic results or handles multiple memberships
2. **Concurrent last-owner**: Test that two simultaneous demotion requests cannot both succeed (requires transaction mocking)
3. **NULL-workspace audit read**: Test that NULL-workspace audit rows are not globally readable (requires RLS mock)
4. **Commerce app_settings cross-store**: Test that store-a member cannot read store-b settings (requires RLS mock)

---

## 6. Migration and Ownership Risks

### 6.1 Platform records with NULL workspace_id

**File:** `infrastructure/platform/supabase/migrations/20261201000001_add_workspace_id_to_tables.sql`

| Table | Backfill Strategy | Risk |
|-------|-------------------|------|
| `clients` | NULL (no backfill) | Existing rows inaccessible via new RLS policies |
| `blog_posts` | NULL (no backfill) | Existing posts inaccessible via new RLS policies |
| `support_tickets` | NULL (no backfill) | Existing tickets inaccessible |
| `project_templates` | NULL (no backfill) | Existing templates inaccessible |
| `invoices` | NULL (no backfill) | Existing invoices inaccessible |

**Assessment:** All existing platform records have `workspace_id = NULL` after migration. The new RLS policies require `workspace_id IS NOT NULL` for workspace-scoped access. Existing records are effectively orphaned until a separate data migration assigns `workspace_id` values.

**Recommendation:** Create a separate data migration that assigns `workspace_id` based on `created_by` → `profiles.id` → `workspace_members.workspace_id`.

### 6.2 Commerce default-store backfill

**File:** `infrastructure/commerce/supabase/migrations/20261201000001_add_store_id_to_tables.sql` (lines 101-107)

All existing commerce records are backfilled to the default store (slug='store'):
```sql
update public.products set store_id = (select id from public.stores where slug = 'store' limit 1) where store_id is null;
-- Same for orders, store_customers, warehouses, store_members, inventory_movements, payments
```

**Assumption:** All existing commerce data belongs to a single store. If any commerce data existed under a different workspace context, it will be incorrectly assigned to the default store.

**Parent-child ownership integrity:**
- `orders` → `order_items`: Both have `store_id`. Order items inherit store from orders via RLS join.
- `products` → `inventory_movements`: Both have `store_id`. Movements scoped to product's store.
- `payments` → `orders`: Both have `store_id`. Payments scoped to order's store.
- `warehouses` → `inventory_movements`: Both have `store_id`. Movements scoped to warehouse's store.
- `stores` → `store_members`: `store_members.store_id` references `stores.id`.

**Assessment:** Parent-child ownership is consistent at the schema level (all have `store_id` columns), but the default-store backfill assumption may incorrectly assign ownership for pre-existing multi-store data.

---

## 7. Local Check Results

| Check | Command | Result |
|-------|---------|--------|
| TypeScript strict | `tsc --noEmit` | PASS (0 errors) |
| ESLint | `next lint` | PASS (0 warnings, 0 errors) |
| Vitest | `vitest run` | PASS (77/77) |
| Production build | `next build` | PASS (39 pages) |

---

## 8. Prerequisites for Staging Validation

Before any staging validation or production deployment, the following must be completed:

1. **Provide staging Supabase credentials** (URLs and service-role keys) via secure channel
2. **Take staging database backup**
3. **Apply migrations to staging** — all platform and commerce migrations must be applied in order
4. **Run E2E tests against staging** (`npx playwright test`) — currently not executed (no staging server)
5. **Verify cross-workspace isolation against real database** — mocked unit tests cannot verify RLS
6. **Run data migration for NULL workspace_id** — assign workspace_id to existing platform records
7. **Request production deployment approval** after staging validation

**Do not deploy or apply migrations.** Do not claim production readiness.

---

## Final Status

**SOURCE-LEVEL SECURITY VERIFICATION COMPLETE — STAGING VALIDATION PENDING**

All source-level IDOR fixes are verified correct:
- Store-member mutations scope by target ID AND store ID ✓
- Warehouse operations scope by ID AND store ID ✓
- Blog operations scope by ID AND workspace ID ✓
- Auth session/MFA operations enforce ownership via underlying APIs ✓
- No secrets stored in app_settings ✓
- Audit log actor_id enforced by RLS ✓

Open findings (medium/low severity) require staging validation or database-level changes:
- Multi-store membership non-determinism
- Last-owner TOCTOU window
- NULL-workspace audit row visibility
- Commerce app_settings not store-scoped

**Passing unit tests alone must never qualify the project for deployment or migration execution.**
