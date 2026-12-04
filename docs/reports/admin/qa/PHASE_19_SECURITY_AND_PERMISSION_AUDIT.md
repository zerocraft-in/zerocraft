# ZeroCraft Admin — Phase 19 Security and Permission Audit

Tested: 2026-12-02 19:43:20 +05:30
Target: https://admin.zerocraft.in
No database queries, writes, migrations, role changes, or production configuration changes were performed.

## Results

| Check | Result | Finding |
|---|---|---|
| HTTPS and authenticated shell | PASS | Production host loaded over HTTPS and existing session was active. |
| Unauthenticated protected-route redirect | PASS | Isolated `/store/products` request redirected to `/login`. |
| Server-only service-role usage | PASS (source review) | Service-role clients are in server-side database packages/actions; no service-role names were found in the Admin static bundle during the prior verification. |
| Platform/Commerce client separation | PASS (source review) | Studio dashboard uses Platform client; Store dashboard uses Commerce client. |
| UI role visibility | NOT VERIFIED | Only the existing account was available; owner/manager/staff accounts were not available for comparison. |
| Server-side RBAC coverage | BLOCKED | Shell layout verifies authentication only. Most route pages are static shells; permission enforcement is concentrated in server actions/settings helpers and cannot be proven for every route from one account. Required action: run a staging matrix with owner, manager, and staff accounts and verify every read/write endpoint server-side. |
| RLS enforcement | NOT VERIFIED | Existing Phase 18 reports explicitly state no PostgreSQL RLS validation was executed. Required action: run the prepared read-only/staging RLS test plan with isolated role accounts; do not use service-role clients as proof of RLS. |
| Cross-workspace / cross-store isolation | BLOCKED | Existing ownership mappings and database-level validation remain unresolved. Required action: approve ownership mappings, validate workspace/store predicates in staging, and document negative access tests. |
| Backup/restore readiness | BLOCKED | Phase 18 backup/rollback report has pending backup, scope, restore, verification, and operator evidence. Required action: complete and evidence platform + Commerce staging backup/restore drill before treating production readiness as complete. |
| CRUD authorization | NOT EXECUTED | Production writes were prohibited. Required action: execute create/update/delete tests only in an approved isolated staging/test workspace. |

## Source-level security observations

- `apps/admin/middleware.ts` protects routes by authentication and redirects legacy paths.
- `apps/admin/app/(shell)/layout.tsx` checks for a session but does not itself resolve workspace membership.
- `apps/admin/lib/permissions/server.ts` resolves the caller and checks permissions for protected server actions.
- `createPlatformAdminClient()` and `createCommerceAdminClient()` bypass RLS by design; this makes application authorization and ownership correctness critical.
- Existing Phase 18 reports identify unresolved NULL `workspace_id` / `store_id` ownership records and unexecuted RLS validation.

## Security decision

Security status: **BLOCKED for a full production security sign-off**. The live route guard passed, but RLS, cross-tenant isolation, role coverage, and backup/restore evidence were not verifiable without authorized staging/database work.

