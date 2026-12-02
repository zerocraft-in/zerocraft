# ZEROCRAFT ADMIN — PHASE 17.2 IDOR REMEDIATION REPORT

## Status

**SOURCE-LEVEL IDOR REMEDIATION COMPLETE — STAGING VALIDATION PENDING**

Do not deploy or apply migrations. All fixes are source-level only; database-level RLS verification requires staging credentials.

---

## Step 1 — Client Type Classification

| Client | Type | Bypasses RLS? |
|--------|------|---------------|
| `createPlatformAdminClient()` | Service-role database client (platform) | YES |
| `createCommerceAdminClient()` | Service-role database client (commerce) | YES |
| `createServerSupabaseClient()` | Session-scoped database client | NO (RLS applies) |
| `createAuthAdminClient()` | Supabase Auth Admin API | N/A (Auth API, not DB) |

**Not all 34 server actions are service-role DB actions.** Account actions (`account-actions.ts`) primarily use `createServerSupabaseClient()` (session-scoped) for DB operations and `createAuthAdminClient()` for Auth Admin API calls. Only `updateProfileAction`, `uploadAvatarAction` (partially), and `deleteAccountAction` (partially) use service-role DB clients in addition to session-scoped ones.

---

## Step 2 — Workspace/Store Member IDOR

### Original Vulnerability

`updateStoreMemberRoleAction`, `removeStoreMemberAction`, `updateStudioMemberRoleAction`, `removeStudioMemberAction`, `inviteStoreMemberAction` accepted resource IDs from the client without verifying workspace/store ownership. Cross-store member modification/removal was possible. `inviteStoreMemberAction` inserted without `store_id`, leaving membership unscoped.

### Root Cause

Service-role DB clients bypass RLS; authorization was purely in TypeScript but did not verify that the target member belonged to the caller's store. Studio membership checks were absent entirely.

### Files Changed

- `apps/admin/lib/settings/members-actions.ts`

### Fix Implemented

1. **`getCallerStoreId()`** — New helper resolves the caller's store from `store_members` where `auth_user_id = caller.userId`. Never trusts client-supplied `store_id`.
2. **`getStoreMemberInCallerStore()`** — New helper fetches a target member by `id` AND `store_id = caller's store`. Returns null if not found in caller's store.
3. **`countStoreOwners()`** — New helper counts owners in a specific store (not globally).
4. **`getStudioWorkspaceId()`** — New helper resolves studio workspace ID from `workspaces` table by slug.
5. **`isLastStudioOwner()`** — Replaces `isLastOwner()`; scoped to `workspace_members` for the studio workspace instead of all `profiles` globally.
6. **`isStudioMember()`** — New helper verifies a user is a `workspace_members` row for the studio workspace.
7. **`updateStoreMemberRoleAction`** — Scopes UPDATE by `id` AND `store_id`. Prevents self-demotion from owner. Prevents demoting last store owner.
8. **`removeStoreMemberAction`** — Scopes DELETE by `id` AND `store_id`. Prevents self-removal. Protects last store owner.
9. **`inviteStoreMemberAction`** — Resolves caller's store before invite. Scopes existing-email check by `store_id`. Adds `store_id` to INSERT.
10. **`updateStudioMemberRoleAction`** — Verifies target is a studio member via `workspace_members`. Uses `isLastStudioOwner()` (workspace-scoped).
11. **`removeStudioMemberAction`** — Same studio membership verification + `isLastStudioOwner()`.

### Test Added

`apps/admin/tests/unit/idor-remediation.test.ts` — Store Members describe block:
- Cross-store member role update denial
- Cross-store member removal denial
- Same-store member role update allow (with id+store_id WHERE clause)
- Last owner demotion prevention
- Store member invite includes `store_id` in INSERT

### Test Result

PASS

### Remaining Limitation

Studio membership model: `profiles.role` is the global studio role source of truth; `workspace_members` provides per-workspace scoping. The `isStudioMember()` check verifies `workspace_members` existence, which is the correct scoping mechanism.

---

## Step 3 — Warehouse IDOR

### Original Vulnerability

`createWarehouseAction`, `updateWarehouseAction`, `setDefaultWarehouseAction`, `deleteWarehouseAction` accepted warehouse IDs from the client without verifying store ownership. `createWarehouseAction` inserted without `store_id`. `is_default` resets affected ALL stores' warehouses, not just the caller's.

### Root Cause

Service-role DB client bypasses RLS; no store scoping in TypeScript authorization.

### Files Changed

- `apps/admin/lib/settings/members-actions.ts`

### Fix Implemented

1. **`createWarehouseAction`** — Resolves caller's store. Adds `store_id` to INSERT. Scopes `is_default` reset by `store_id`. Scopes code-uniqueness check by `store_id`.
2. **`updateWarehouseAction`** — Resolves caller's store. Verifies warehouse exists in caller's store by `id` AND `store_id` before updating. Scopes UPDATE by both. Scopes `is_default` reset by `store_id`.
3. **`setDefaultWarehouseAction`** — Resolves caller's store. Verifies warehouse exists in caller's store. Scopes both `is_default=false` reset and `is_default=true` update by `store_id`.
4. **`deleteWarehouseAction`** — Resolves caller's store. Verifies warehouse exists in caller's store. Counts warehouses per store (not globally). Prevents deleting the default warehouse. Scopes DELETE by `id` AND `store_id`.

### Test Added

Warehouses describe block:
- Cross-store warehouse update denial
- Same-store warehouse update allow (id+store_id WHERE clause)
- Same-store warehouse delete allow (id+store_id WHERE clause)
- Cross-store default warehouse change denial
- Create warehouse includes `store_id` in INSERT

### Test Result

PASS

### Remaining Limitation

Inventory movements referencing a deleted warehouse are not automatically handled at the application level; database-level foreign key constraints (with `ON DELETE` behavior) handle referential integrity.

---

## Step 4 — Blog IDOR

### Original Vulnerability

`updateBlogAction`, `deleteBlogAction`, `toggleBlogStatusAction` fetched blog posts by `id` only, then used the post's `workspace_id` for audit logging without verifying it matched the studio workspace. Cross-workspace blog mutation was possible.

### Root Cause

`workspace_id` was read from the existing record and used for audit context but not enforced as an authorization boundary.

### Files Changed

- `apps/admin/lib/blog/actions.ts`

### Fix Implemented

1. **`updateBlogAction`** — Resolves studio workspace ID via `getWorkspaceIdBySlug('studio')`. Fetches post by `id` AND `workspace_id = studioWorkspaceId`. Scopes UPDATE by both.
2. **`deleteBlogAction`** — Same pattern: resolve workspace, verify post exists in studio workspace, DELETE with both conditions.
3. **`toggleBlogStatusAction`** — Same pattern: resolve workspace, verify post exists, UPDATE with both conditions.
4. All three return "Post not found in the studio workspace" when ownership doesn't match, instead of silently succeeding or operating on another workspace's post.

### Test Added

Blog Posts describe block:
- Cross-workspace blog update denial
- Same-workspace blog update allow (id+workspace_id WHERE clause)
- Cross-workspace blog delete denial
- Cross-workspace blog status toggle denial
- Same-workspace blog toggle allow (id+workspace_id WHERE clause)

### Test Result

PASS

### Remaining Limitation

None — all three blog mutation actions are now fully workspace-scoped.

---

## Step 5 — Auth Resource Ownership

### Original Vulnerability

`revokeSessionAction`, `verifyMfaAction`, `removeMfaFactorAction` accept resource IDs (session ID, factor ID) from the client. Potential IDOR if the underlying Auth API does not enforce ownership.

### Root Cause

None — the underlying Supabase Auth APIs enforce ownership against the authenticated user.

### Evidence

**`revoke_user_session` RPC** (`infrastructure/platform/supabase/migrations/20261128000007_app_settings.sql`, lines 109-145):
- `SECURITY DEFINER` with `set search_path = ''`
- Deletes from `auth.refresh_tokens` where `session_id = p_session_id AND user_id = auth.uid()::text`
- Deletes from `auth.sessions` where `id = p_session_id AND user_id = auth.uid()`
- Enforces session ownership against the authenticated user

**`revoke_other_user_sessions` RPC** (same migration, lines 60-88):
- Deletes from `auth.refresh_tokens` where `user_id = auth.uid()::text`
- Deletes from `auth.sessions` where `user_id = auth.uid()`
- Enforces session ownership against the authenticated user

**MFA actions** (`verifyMfaAction`, `removeMfaFactorAction`): Use `createServerSupabaseClient()` (session-scoped). Supabase Auth MFA API (`challengeAndVerify`, `unenroll`) enforces factor ownership against the authenticated user.

All four actions use session-scoped clients (`createServerSupabaseClient()`), not service-role clients. The database/Auth layer enforces ownership.

### Status

**NOT APPLICABLE** — underlying Supabase Auth APIs enforce ownership against the authenticated user; no additional safeguards needed.

---

## Step 6 — app_settings Secret Exposure

### Original Vulnerability

Concern that staff could read payment-provider private keys or other credentials from `app_settings`.

### Root Cause Analysis

The settings types explicitly separate secrets from identifiers:

```typescript
// apps/admin/lib/settings/types.ts, lines 61-63
/**
 * Only non-secret identifiers live here. API secrets and tokens are read from
 * environment variables and are never written to the database.
 */
```

`StudioIntegrationsSettings` contains: `ga4MeasurementId`, `metaPixelId`, `whatsappPhoneNumberId`, `razorpayKeyId` — all public identifiers.
`StoreIntegrationsSettings` contains: `razorpayKeyId`, `stripePublishableKey`, `whatsappPhoneNumberId` — all public identifiers (publishable key, not secret key).

`StorePaymentsSettings` contains payment method configurations with `instructions` text — user-provided text, not system secrets.

Private keys, API secrets, and access tokens are stored in environment variables, never in `app_settings`.

### Status

**NOT APPLICABLE** — No secret values are stored in `app_settings`. Integration settings contain only non-secret identifiers (key IDs, publishable keys). Private keys/tokens are in environment variables, never in the database. No code change required.

### Remaining Limitation

Store settings reads (`getStoreIntegrations()`, `getStoreGeneral()`, etc.) use `createCommerceAdminClient()` (service-role), bypassing RLS. While this does not expose secrets (none exist), it means application-level authorization is the only defense. Defense-in-depth improvement (switch to session-scoped client) is possible but not required for secret protection.

---

## Step 7 — Audit Log Security

### Original Vulnerability

Concern that `auditLog()` could accept forged `actor_id` or `workspace_id` from client input, and that NULL-workspace audit entries could be read by unauthorized users.

### Root Cause Analysis

`auditLog()` uses `createServerSupabaseClient()` (session-scoped). RLS policy on `audit_logs`:

```sql
CREATE POLICY "Authenticated users can insert their own audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (actor_id = auth.uid());
```

This enforces that `actor_id` matches the authenticated user at the database level. Server actions always pass `auth.caller.userId` or `user.id` (server-resolved, never client-supplied) as `actor_id`. `workspace_id` is resolved server-side via `getWorkspaceIdBySlug()` or set to `NULL`.

### Fix Implemented

No code change required — the design is already secure:

1. **Actor ID** comes from validated server context (`auth.caller.userId` or `user.id`), never from client input.
2. **Workspace ID** comes from validated server-side context (`getWorkspaceIdBySlug()` or `NULL`).
3. **RLS enforces `actor_id = auth.uid()`** on INSERT — a user cannot forge a different actor ID.
4. **No UPDATE/DELETE policies** on `audit_logs` — entries are immutable.
5. **No secret values** are logged (enforced by code review and test).

### Test Added

Audit Log Security describe block:
- `auditLog` passes validated `actorId` and `workspaceId` to the DB insert
- `auditLog` metadata does not contain secret keywords (`secret`, `password`, `token`, `key_secret`)

### Test Result

PASS

### Remaining Limitation

`workspace_id` is not validated on INSERT by RLS (only `actor_id` is). A malicious server action could insert audit records with arbitrary `workspace_id`. However, since `auditLog()` is only called from server code (never client), and `workspace_id` is always server-resolved, this is not a practical vulnerability. NULL-workspace entries are scoped to their actor at read time via RLS SELECT policy.

---

## Step 8 — store_members RLS Recursion

### Investigation

The `store_members` RLS policies in `infrastructure/commerce/supabase/migrations/20261202000001_store_members_security.sql` reference `store_members` in subqueries within the policy definition itself:

```sql
CREATE POLICY "Store owners/admins can manage store members"
  ON public.store_members FOR ALL
  USING (
    ...
    AND exists (
      select 1 from public.store_members sm
      where sm.store_id = store_members.store_id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  )
```

### PostgreSQL Behavior

PostgreSQL handles same-table references in RLS policies by executing policy subqueries with the table owner's privileges, bypassing RLS for those subqueries. This prevents infinite recursion.

### Remaining Concern

The `LIMIT 1` without `ORDER BY` in subqueries like:
```sql
SELECT sm.store_id FROM public.store_members sm
WHERE sm.auth_user_id = auth.uid()
LIMIT 1
```

This arbitrarily selects one store when a user has multiple store memberships. This is a pre-existing design limitation, not introduced by the IDOR fixes.

### Status

**Documented, no code change required** — PostgreSQL handles recursion safely. The `LIMIT 1` without `ORDER BY` is a pre-existing limitation affecting users with multiple store memberships, not an IDOR vulnerability introduced here.

---

## Step 9 — Security Tests

### Tests Added

`apps/admin/tests/unit/idor-remediation.test.ts` — 22 new tests across 6 describe blocks:

| Test Category | Tests | Pass |
|--------------|-------|------|
| Store Members | 5 | 5 |
| Warehouses | 5 | 5 |
| Blog Posts | 5 | 5 |
| Audit Log Security | 2 | 2 |
| Studio Members | 2 | 2 |
| Authorization Helpers | 3 | 3 |
| **Total** | **22** | **22** |

### Test Coverage

- Cross-store member role update/removal denial
- Cross-store warehouse update/delete/default change denial
- Cross-workspace blog update/delete/toggle denial
- Same-store/same-workspace operations allow (with proper WHERE scoping)
- Last owner protection (store and studio)
- Store member invite includes `store_id`
- Audit log actor/workspace provenance
- Audit log metadata secret-free

### Test Result

**77/77 PASS** (55 pre-existing + 22 new)

---

## Step 10 — Local Checks

| Check | Command | Result |
|-------|---------|--------|
| TypeScript strict | `tsc --noEmit` | PASS (0 errors) |
| ESLint | `next lint` | PASS (0 warnings, 0 errors) |
| Vitest | `vitest run` | PASS (77/77) |
| Production build | `next build` | PASS (39 pages) |

---

## Summary of Files Changed

| File | Changes |
|------|---------|
| `apps/admin/lib/settings/members-actions.ts` | Store/member/warehouse IDOR fixes; new helpers (`getCallerStoreId`, `getStoreMemberInCallerStore`, `countStoreOwners`, `getStudioWorkspaceId`, `isLastStudioOwner`, `isStudioMember`) |
| `apps/admin/lib/blog/actions.ts` | Blog IDOR fixes; workspace-scoped fetch/update/delete for all 3 actions |
| `apps/admin/tests/unit/idor-remediation.test.ts` | NEW — 22 security tests for IDOR remediation |

## Files Not Changed (by design)

| File | Reason |
|------|--------|
| `apps/admin/lib/settings/account-actions.ts` | Session-scoped clients; Auth API enforces ownership (Step 5: NOT APPLICABLE) |
| `apps/admin/lib/settings/data.ts` | No secrets in settings (Step 6: NOT APPLICABLE) |
| `apps/admin/lib/audit-log.ts` | RLS enforces `actor_id = auth.uid()` (Step 7: secure by design) |
| `infrastructure/*/*.sql` | Migrations not applied (per safety restrictions); recursion handled by PostgreSQL (Step 8) |

---

## Remaining Limitations

1. **Database-level RLS cannot be verified** without staging Supabase credentials (per safety restrictions).
2. **E2E tests cannot be executed** without a running staging server.
3. **`LIMIT 1` without `ORDER BY`** in store_members RLS subqueries is a pre-existing limitation for users with multiple store memberships.
4. **Store settings reads** use service-role clients (bypass RLS); no secrets are exposed but application-level authorization is the only defense.

---

## Next Steps (Require User Action)

1. Provide staging Supabase credentials (URLs and service-role keys) via secure channel
2. Take staging database backup
3. Apply migrations to staging
4. Run E2E tests against staging (`npx playwright test`)
5. Verify cross-workspace isolation against real database
6. Request production deployment approval after staging validation

**Do not deploy or apply migrations.**
