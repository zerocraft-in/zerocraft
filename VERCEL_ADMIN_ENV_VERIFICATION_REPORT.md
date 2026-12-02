# Vercel Admin Environment Verification Report

Date: 2026-12-02 (Asia/Calcutta)

## Decision

**PASS for name/scope alignment and local build configuration.**  
**BLOCKED for secret-value verification and production deployment approval.**

No Vercel values were revealed or changed. No deployment, migration, Supabase database write, or production infrastructure change was performed.

## 1. Variable name verification

Vercel project: `zerocraft-admin`  
Vercel scope: `zerocraft studio`  
Observed Vercel scope for each variable: **Production and Preview**  
Values: masked and intentionally not inspected.

| Variable | Admin source/config usage | Vercel name present | Scope |
|---|---|---|---|
| `NEXT_PUBLIC_STORE_URL` | Example/config metadata only; not referenced by current Admin source | PASS | Production and Preview |
| `NEXT_PUBLIC_WEB_URL` | Example/config metadata only; not referenced by current Admin source | PASS | Production and Preview |
| `NEXT_PUBLIC_SITE_URL` | Auth callback URL in `apps/admin/lib/auth/actions.ts` | PASS | Production and Preview |
| `SUPABASE_SERVICE_ROLE_KEY` | Platform server/admin client | PASS | Production and Preview |
| `COMMERCE_SUPABASE_SERVICE_ROLE_KEY` | Commerce server/admin client | PASS | Production and Preview |
| `NEXT_PUBLIC_SUPABASE_URL` | Platform client and auth-core clients | PASS | Production and Preview |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Platform browser/server session clients | PASS | Production and Preview |
| `COMMERCE_SUPABASE_URL` | Commerce client and Admin store dashboard | PASS | Production and Preview |
| `COMMERCE_SUPABASE_ANON_KEY` | Commerce browser client | PASS | Production and Preview |

Anthropic remains optional/deferred. `ANTHROPIC_API_KEY` is not used by the current Admin route source and was not added to the required Turbo build environment list.

## 2. Turbo configuration

Before this verification, `turbo.json` declared no task environment variables. That left the Admin build task without an explicit passthrough/cache declaration for the Supabase values used by server-rendered Admin pages.

The `build.env` list now contains only the Admin runtime/build dependencies:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `COMMERCE_SUPABASE_URL`
- `COMMERCE_SUPABASE_ANON_KEY`
- `COMMERCE_SUPABASE_SERVICE_ROLE_KEY`

`NEXT_PUBLIC_WEB_URL`, `NEXT_PUBLIC_STORE_URL`, and optional `ANTHROPIC_API_KEY` were intentionally not added because current Admin build/source inspection found no required use for them.

## 3. Previous build failure

The failing route was `/store/dashboard`:

```text
Error occurred prerendering page "/store/dashboard"
Error: supabaseUrl is required.
```

The exact path is:

1. `apps/admin/app/(shell)/store/dashboard/page.tsx` calls `createCommerceAdminClient()` while rendering the server page.
2. `packages/database/src/commerce/index.ts` passes `process.env.COMMERCE_SUPABASE_URL` as the Supabase URL.
3. If that variable is absent from the build process, Supabase throws `supabaseUrl is required` before the query can run.

The primary root cause was missing environment passthrough/declaration for the Commerce Supabase variables. The Vercel environment names now exist and the Turbo build task now declares the required variables. `COMMERCE_SUPABASE_SERVICE_ROLE_KEY` remains required for the same server client after the URL is available, but it is not the variable named by this specific error.

This is server-side initialization: the page is not a client component and no service-role variable is referenced from a client file. The page does perform read-only dashboard queries through the admin client, so the build/runtime environment must be configured deliberately; service-role credentials must never enter client bundles.

## 4. Security checks

- Service-role variable names are used only by server/admin client modules and server-rendered/action code.
- No client file references a service-role variable or Admin client constructor.
- Static bundle scan found no service-role variable names.
- Platform variables and Commerce variables remain separate.
- Anthropic remains deferred and optional.
- No database writes, migrations, backfills, or production configuration changes were performed.

## 5. Changes made

- Added the Admin-required environment list to `turbo.json` under `tasks.build.env`.
- Updated `apps/admin/.env.example` with neutral Platform and Commerce placeholders and all required variable names.
- Did not modify Vercel values or scopes.

## 6. Validation

| Check | Result |
|---|---|
| Admin TypeScript | PASS — `pnpm --filter @zerocraft/admin typecheck` |
| Admin ESLint | PASS — no warnings/errors; Next deprecation notice only |
| Admin Vitest | PASS — 7 files, 116 tests |
| Admin production build | PASS — 39 routes generated |
| Vercel variable names/scopes | PASS — all nine names present in Production and Preview, values masked |
| Secret-value verification | BLOCKED — intentionally not inspected |
| Production deployment | NOT TESTED — explicitly not run |

## Remaining blockers

1. An authorized owner must confirm the masked Vercel values come from the correct Platform and Commerce Supabase projects without exposing them in chat or reports.
2. Production database ownership, backup/restore, and RLS gates from the existing Phase 18 reports remain unresolved.
3. Deployment remains intentionally untested and must not proceed until those gates are cleared.
