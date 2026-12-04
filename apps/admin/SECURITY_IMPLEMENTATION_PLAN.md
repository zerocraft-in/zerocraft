# ZeroCraft security implementation

## Implemented in this change

- Added `pnpm security:gates`, which runs hosted migration dry-runs, migration-history checks, and security-advisor checks for Platform and Commerce.
- Added the `Security Gates` GitHub Actions workflow. Pull requests targeting `main` must pass the Supabase gates and the isolated staging RLS regression job.
- Added permanent Playwright coverage for two identities and two workspaces/stores. The test deliberately requires all staging secrets in CI; it does not silently fall back to production.
- Session reads and mutations now explicitly call `supabase.auth.getUser()` in the server boundary before invoking the database RPC.

## Session RPC decision

The four session functions remain database RPCs because Supabase Auth stores session records in the protected `auth` schema; a normal Next.js server action cannot query or revoke those rows directly. Replacing them with a service-role shortcut would widen the trust boundary and create a higher-impact failure mode. The safe boundary is therefore:

1. Next.js server action/server component calls `auth.getUser()`.
2. The authenticated Supabase client invokes the RPC.
3. The RPC enforces `auth.uid()` ownership in SQL.
4. ACLs deny `anon` and `public`; only `authenticated` and `service_role` can execute.

The four remaining Platform advisor findings are the documented consequence of this required Auth access. They are not a reason to expose the functions to anonymous callers.

## Staging activation still required

The repository is ready for isolated staging, but the hosted projects are currently Free/NANO and have no preview branches. Creating branches or upgrading to Pro is a billable external action, so it was not performed automatically. Before enabling the required CI RLS job:

1. Create one isolated Platform preview project/branch and one isolated Commerce preview project/branch (or upgrade the organization and create branches).
2. Apply migrations with `supabase db push` against those refs.
3. Create two test Auth users, two workspaces, two stores, and one membership per identity.
4. Add the variables in `.env.staging.example` as GitHub Actions secrets and configure the same preview public variables in Vercel Preview.
5. Run `pnpm --dir apps/admin exec playwright test tests/e2e/rls-cross-tenant.spec.ts --project=chromium`.

## Recovery and Auth hardening status

- Refresh-token rotation is enabled in the checked-in Supabase configuration; local defaults use a one-hour JWT and ten-second reuse interval.
- Secure password change is enabled in the hosted Auth settings. Requiring the current password remains intentionally off because magic-link/OTP flows are supported.
- Leaked-password protection is not enabled because the current hosted projects are on Free/NANO; Supabase exposes that control only on Pro and above.
- Scheduled backups/PITR and restore-to-new-project drills require a paid plan or an independently managed backup target. They remain a release gate, not a claim of completion.

## Release gate

Do not run production `supabase db push` as part of a normal application merge. The migration gate must pass first, then a preview deployment and full Admin QA must pass. Production migration requires a separately recorded recovery decision and the hosted backup/PITR gate above.
