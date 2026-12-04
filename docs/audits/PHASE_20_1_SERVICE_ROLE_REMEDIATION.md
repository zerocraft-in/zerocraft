# Phase 20.1 — Service-Role Remediation

## Status

**PROPOSED — HUMAN APPROVAL REQUIRED**

No service-role key is exposed to client code. The database package keeps service-role construction in server-imported modules, but the Admin application uses those clients broadly. Because service-role clients bypass RLS, every use requires a complete server-side identity, membership, role, and target-tenant check.

## Inventory

| Source / function group | Operation | Why elevated access is used today | Safe replacement status | Required boundary |
|---|---|---|---|---|
| apps/admin/app/page.tsx WorkspacesPage | Platform and Commerce aggregate reads | Server dashboard currently uses admin clients | PROPOSED | Authenticate, require both approved workspace memberships, and add tenant filters before querying. Prefer request-bound clients after RLS remediation. |
| apps/admin/app/(shell)/studio/dashboard/page.tsx | Platform metric reads | Server dashboard uses Platform admin client | PROPOSED | Require Studio membership before any query; filter workspace_id after ownership model is approved. |
| apps/admin/app/(shell)/store/dashboard/page.tsx | Commerce product/order metric reads | Server dashboard uses Commerce admin client | PROPOSED | Require Store membership and an explicit store ID; filter every aggregate by that store. |
| Studio blog pages | Platform blog reads | Current pages use admin client | PROPOSED | Require Studio membership; use RLS-bound client after policy repair or retain service role only behind verified membership. |
| apps/admin/lib/blog/actions.ts | Blog insert/update/delete | Server action needs controlled writes and currently uses service role | ELEVATED ACCESS MAY BE NECESSARY | Permission check, canonical Studio membership, server-resolved workspace ID, target row scope, sanitized payload, audit event. |
| apps/admin/lib/settings/data.ts | Platform reads/writes; Commerce settings/warehouse/member/product reads | Settings code supports server-only privileged settings access | PROPOSED | Require tenant ID for every Store operation; never allow legacy unscoped reads/writes; use request-bound client where RLS supports it. |
| apps/admin/lib/settings/members-actions.ts | Workspace/store member CRUD, role changes, warehouse writes | Admin account and cross-table operations | ELEVATED ACCESS MAY BE NECESSARY | Verify caller membership for the exact tenant, target membership, and corrected atomic DB functions. |
| apps/admin/lib/settings/account-actions.ts | Profile updates, avatar metadata, account removal, Auth Admin calls | Auth-admin operations and cross-project account cleanup | ELEVATED ACCESS REQUIRED FOR AUTH ADMIN | Require authenticated self/owner boundary; never accept arbitrary target IDs; keep Auth Admin server-only. |
| apps/admin/lib/permissions/server.ts | Commerce membership lookup | Current caller resolution uses Commerce admin client | PROPOSED | Resolve exact store membership; do not use maybeSingle until membership cardinality is approved; no global role fallback. |
| apps/admin/lib/audit-log.ts | Audit insert through request-bound client | Uses authenticated request context, not service role | FIXED LOCALLY / KEEP | Keep request-bound client; database policy must validate actor and workspace membership. |

## Function-level inventory

The grouped rows above cover these concrete functions:

- settings/data.ts: readPlatformSetting, writePlatformSetting, readStoreSetting, writeStoreSetting, getStudioMembers, getCurrentProfile, getStoreGeneral, getStoreInventory, getStorePayments, getStoreShipping, getStoreIntegrations, getWarehouses, getStoreMembers, getLowStockProducts, getWorkspaceIdBySlug.
- settings/members-actions.ts: getStudioWorkspaceId, verifyCallerStoreMembership, verifyCallerWorkspaceMembership, countStoreOwners, getStoreMemberInCallerStore, getStudioMemberInCallerWorkspace, isLastStudioOwner, isStudioMember, all Studio/Store member actions, and all warehouse actions.
- settings/account-actions.ts: updateProfileAction, uploadAvatarAction, changeEmailAction, deleteAccountAction, plus profile/avatar/account cleanup paths; Auth Admin calls remain elevated.
- blog/actions.ts: createBlogAction, updateBlogAction, deleteBlogAction, toggleBlogStatusAction.
- permissions/server.ts: getCaller and its Commerce membership lookup.
- app/page.tsx, Studio dashboard, Store dashboard, and Studio blog pages: server component aggregate/list reads.

## Safe conclusions

- Do not replace service-role clients globally. A request-bound client is safe only after the corresponding RLS policy and ownership semantics are verified.
- Auth Admin operations genuinely require an elevated Supabase Auth API and must remain server-only.
- Blog writes can retain service role temporarily only with permission, canonical membership, and target workspace verification.
- Dashboard aggregate reads are candidates for request-bound clients after tenant filters and RLS are corrected.
- Service-role values must never appear in NEXT_PUBLIC variables, client components, browser bundles, logs, or reports.

## Required sequence

1. Approve canonical membership and ownership semantics.
2. Apply and verify RLS/constraint migrations in isolated staging.
3. Add exact tenant authorization to pages and server actions.
4. Move reads to request-bound clients where RLS behavior is proven.
5. Retain elevated clients only for operations that genuinely require them.
6. Add adversarial tests for missing membership, cross-tenant IDs, and role boundaries.

| Item | Classification |
|---|---|
| Secret exposure | PASS |
| Global blind replacement | BLOCKED — OWNERSHIP DECISION REQUIRED |
| Dashboard service-role reads | PROPOSED — HUMAN APPROVAL REQUIRED |
| Auth Admin client | PROPOSED — HUMAN APPROVAL REQUIRED |
| Audit logger request-bound client | FIXED LOCALLY / KEEP |
| Production changes | NOT PERFORMED |
