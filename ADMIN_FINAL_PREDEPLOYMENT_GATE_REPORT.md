# ZeroCraft Admin — Final Pre-Deployment Gate Report

Date: 2026-12-02 (Asia/Calcutta)

## Decision

**BLOCKED — do not deploy to production.**

The Admin code passes local build checks and the Vercel/DNS identity is correct, but required production secrets and database safety evidence remain unresolved. No deployment, migration, database write, DNS change, or production environment change was performed during this gate.

## Gate checks

| Check | Status | Evidence / remaining action |
|---|---|---|
| Local working tree clean | PASS | `main...origin/main`; no uncommitted changes |
| Latest `main` commit | PASS | `aece1795d40a02d691cc3b0730f0fbfdcf8340c9` (`docs: record Admin Vercel and DNS setup`) |
| GitHub remote | PASS | `https://github.com/zerocraft-in/zerocraft` |
| Vercel project exists | PASS | `zerocraft-admin` under `zerocraft studio` |
| Vercel GitHub linkage | PASS | Connected to `zerocraft-in/zerocraft` |
| Vercel production branch | PASS | `main` |
| Vercel root directory | PASS | `apps/admin` |
| Framework/build detection | PASS | Next.js; detected pnpm install, Turbo build, default Next output |
| Domain/DNS verification | PASS | Vercel states `admin.zerocraft.in` is properly configured; Cloudflare DNS was not changed in this gate |
| Admin environment variable names audited | PASS | Seven names in `apps/admin/.env.example` audited; no secret values printed |
| Vercel production environment scope | BLOCKED | Admin project has no configured variables. Remaining action: an authorized owner must provide verified production values and configure the Production scope. |
| `NEXT_PUBLIC_SUPABASE_URL` source | BLOCKED | Example URL does not match verified Platform ref `dmykyvgmhvhcjzostsjp`. Remaining action: obtain the canonical URL from the approved Platform project and configure it. |
| Supabase anon key source | BLOCKED | No verified value available. Remaining action: obtain the Platform project's approved public key from the authorized secret source. |
| Supabase service-role key source | BLOCKED | No verified value available. Remaining action: obtain and store it only as a Production secret; never expose it to the client. |
| Anthropic API key source | BLOCKED | No verified value available. Remaining action: obtain it from the approved secret manager and configure it as a Production secret. |
| Public site/store URL configuration | NOT TESTED | Values are documented in the example file but are not configured in Vercel. Remaining action: confirm and add approved Production config values. |
| Admin typecheck | PASS | `pnpm --filter @zerocraft/admin typecheck` |
| Admin lint | PASS | `pnpm --filter @zerocraft/admin lint`; no warnings/errors, aside from Next deprecation notice |
| Admin tests | PASS | 7 files, 116 tests passed |
| Admin production build | PASS | Next build completed; 39 routes generated |
| Database ownership mapping | BLOCKED | Existing Platform rows have unresolved NULL `workspace_id`; Commerce default-store backfills are unverified. Remaining action: complete the Phase 18 ownership register with evidence and explicit approvals before any backfill. |
| Database backup evidence | BLOCKED | No Platform/Commerce backup evidence, scope, retention, location, or timestamps. Remaining action: take approved non-production backups and document both scopes. |
| Restore verification | BLOCKED | No restore procedure/test or responsible operator is documented. Remaining action: test restore for both databases and assign recovery authority. |
| PostgreSQL RLS validation | NOT TESTED | Phase 18 reports contain only source-level review; no database connection was made. Release gate is BLOCKED. Remaining action: run the prepared read-only and cross-tenant tests against an explicitly approved staging database. |
| Migration history/schema compatibility | BLOCKED | Database migration history was not verified; the repository contains forward-only migrations. Remaining action: reconcile the 38 migration files against approved staging history and validate there before production consideration. |
| Deployment-time migrations | PASS | Static scan found no migration command in `.github/workflows`, package lifecycle/build scripts, or Vercel config; no `vercel.json` exists. |
| Deployment-time database writes | PASS | Deployment workflows only install/build or run Wrangler; no deployment-time INSERT/UPDATE/DELETE/UPSERT was found. Runtime Admin actions do contain writes, so unresolved database/RLS gates still prevent release. |
| Production deployment triggered | PASS | No `vercel --prod`, Vercel deploy action, or production deployment was run. |
| Live HTTPS/login/protected-route test | NOT TESTED | Vercel reports no production deployment. Remaining action: deploy only after all BLOCKED gates are cleared, then test these paths. |

## Environment inventory

Required names from `apps/admin/.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_WEB_URL`
- `NEXT_PUBLIC_STORE_URL`

The Vercel Environment Variables page was inspected with the environment filter set to all environments and showed no project variables. No secret values were read, printed, or copied.

## Database evidence reviewed

- `apps/admin/PHASE_18_0_FINAL_REPORT.md`
- `apps/admin/PHASE_18_0_BACKUP_AND_ROLLBACK_REPORT.md`
- `apps/admin/PHASE_18_0_RLS_VALIDATION_REPORT.md`
- `apps/admin/PHASE_18_1_MASTER_OWNERSHIP_APPROVAL_REGISTER.md`
- `apps/admin/PHASE_18_1_STAGING_BACKUP_RESTORE_CHECKLIST.md`

These reports consistently record unresolved ownership, missing backup/restore evidence, and unexecuted database-level RLS validation. No Supabase database was accessed during this gate.

## Required unblock sequence

1. Supply and configure verified Admin Production environment values without exposing secrets.
2. Complete ownership review and approval for Platform and Commerce records.
3. Create and restore-test approved non-production backups; identify the recovery operator.
4. Reconcile migrations and execute read-only/RLS/tenant-isolation validation only against approved staging.
5. Re-run this gate, then deploy and perform live HTTPS, login, and protected-route verification.
