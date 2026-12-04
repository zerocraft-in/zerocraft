# ZeroCraft Admin — Phase 19.1.4 Production-Backed Preview Report

## Final decision

**PREVIEW QA BLOCKED**

The Preview deployment was created successfully from the committed Phase 19.1 remediation history, but authenticated route QA could not be completed because Vercel Deployment Protection redirected the available unauthenticated browser session to Vercel login. The connected authenticated Chrome automation surface also became unavailable and returned `GetCursorPos: Access is denied`. No protection bypass or credential handling was attempted.

## Deployment record

| Check | Status | Evidence |
|---|---|---|
| Remediation commit present locally | PASS | `dde3041d88df0d1ca06821fbee7256f29ec78f17` is the Phase 19.1 remediation commit. |
| Current committed source | PASS | Local `main` HEAD is `878798a17c65ccf853afd58f1eea053f60060615`, containing the remediation and the Phase 19.1.1 report. |
| Working-tree documentation isolation | PASS | The Preview branch was created from committed HEAD; existing uncommitted documentation reorganization was not included. |
| Automatic dashboard writes | PASS | Dashboard initialization contains authentication reads and four Supabase `select` queries only. No insert, update, delete, upsert, or RPC call is invoked. |
| Platform/Commerce separation | PASS | Studio dashboard imports the Platform admin client only; Commerce client configuration remains separate and is not used by Studio. |
| Preview branch creation | PASS | Dedicated branch `phase-19-1-4-preview` was pushed for Preview only. `main` was not changed. |
| Preview deployment creation | PASS | Vercel created Preview deployment `zerocraft-admin-kpje894jz-zerocraft-studio.vercel.app` from commit `878798a`. |
| Preview build | PASS | Vercel reported the deployment completed its build and served the protected Preview host. |
| Production promotion | PASS | No promotion or Production deployment was triggered. |

## Code audit

The audited rendering path is read-only at initialization:

- `apps/admin/app/(shell)/layout.tsx` checks the authenticated session and redirects unauthenticated users to `/login`.
- `apps/admin/app/(shell)/studio/dashboard/page.tsx` calls `getSession()`, creates the Platform admin client, and runs four `select` queries through `Promise.allSettled()`.
- `packages/database/src/platform/index.ts` creates a Supabase client; client construction itself performs no database mutation.
- `packages/auth-core/src/session.ts` calls Supabase Auth `getUser()` for validation. Its `signOut()` function is not imported or invoked by the dashboard path.
- No dashboard page initialization path invokes `insert`, `update`, `delete`, `upsert`, or `rpc`.

Result: no automatic production mutation was found, so the Preview creation gate passed.

## Browser QA matrix

| Check | Status | Evidence / remaining action |
|---|---|---|
| Authenticated `/studio/dashboard` render | BLOCKED | Deployment Protection redirected the available unauthenticated session to Vercel login. Re-run with an authenticated session that can access this exact Preview URL. |
| Authenticated `/store/dashboard` render | BLOCKED | Same Deployment Protection limitation. Re-run with the authenticated Chrome session. |
| Authentication protection | PASS | The protected Preview did not expose the application to the unauthenticated browser; it redirected to Vercel login. Application-level `/login` behavior was not independently exercised on this protected host. |
| Loading UI | NOT VERIFIED | Requires authenticated access to the Preview route. Do not induce loading through mutation or production data changes. |
| Empty-state values | NOT VERIFIED | Must be verified with a safe read-only fixture or observed empty production result; no data was modified. |
| Error fallback and retry UI | NOT VERIFIED | Requires authenticated route access and a safe, non-mutating failure simulation. No production failure was induced. |
| Platform/Commerce separation in browser | NOT VERIFIED | Static code audit passed; live browser confirmation requires authenticated access. |
| Console errors | NOT VERIFIED | Browser session could not reach the protected application page. |
| Network errors | NOT VERIFIED | Browser session could not reach the protected application page. |
| Forms/mutations exercised | PASS | No form was submitted and no CRUD, order, payment, inventory, customer, user, settings, webhook, email, SMS, or notification action was invoked. |

## Production safety confirmation

- Preview was treated as production-connected.
- No database connection was opened by the agent.
- No production records were created, updated, deleted, or backfilled.
- No migration or RLS change was applied.
- No environment variable values or scopes were changed.
- No production deployment or promotion was performed.

## Exact remaining action

An authorized operator must open the recorded Preview URL in the already-authenticated Chrome session and complete read-only checks for `/studio/dashboard` and `/store/dashboard`, including console/network observation and safe loading/error/empty-state verification. Do not bypass Deployment Protection, submit forms, invoke mutation controls, or alter production data. Until those authenticated checks are recorded, the final decision remains **PREVIEW QA BLOCKED**.
