# Hosted Staging Migration Review

Status: prepared for review; no hosted database or production deployment was changed.

## Scope

The local Platform and Commerce Supabase stacks now replay cleanly from an empty database and pass the permanent pgTAP and transactional security checks. The hosted staging review should apply the same migration sequence only after the CI `backend-staging` job is green.

## Migration sequence

Platform:

- `20261207000001_rpc_acl_hardening_followup.sql` — idempotent function ACL hardening.
- `20261207000002_rls_hardening.sql` — existing tenant/RLS hardening.
- `20261207000003_workspace_members_last_owner_guard.sql` — last-owner protection.

Commerce:

- `20261207000001_rpc_acl_hardening_followup.sql` — idempotent function ACL hardening.
- `20261208000001_harden_store_product_visibility.sql` — removes the cross-store anonymous product policy and restricts tenant policies to authenticated users.
- `20261208000002_public_store_catalog.sql` — adds the allow-listed, store-scoped public catalog RPC.

## Required staging gates

1. Confirm the hosted staging project/ref is isolated from production and take a database backup.
2. Run migration replay against a disposable database and verify the migration list has no pending entries.
3. Run `platform_rls_test.sql` and `commerce_rls_test.sql` with pgTAP.
4. Run both `rls_smoke.sql` files, including cross-tenant reads/writes and public catalog isolation.
5. Run authenticated Playwright E2E using staging-only test accounts and cleanup credentials.
6. Verify function ACLs from `information_schema.routine_privileges`; no private helper should be executable by `anon` or `public`.
7. Set `COMMERCE_PUBLIC_STORE_ID` per hosted Store deployment. Resolve this value from the verified store/domain mapping; never accept an arbitrary browser-supplied store id.
8. Review the migration output and test evidence, then approve the hosted staging push.

## Rollout and rollback

Apply to hosted staging first with the repository's Supabase migration workflow. Production promotion is a separate approval after staging evidence is attached to the release. Do not restore the removed global active-products policy: that policy was the identified cross-store exposure. If the public catalog RPC must be disabled, revoke its execute grants and remove the storefront call only through a reviewed follow-up migration.

## Remaining release conditions

- Hosted Supabase project references, staging secrets, and the production deployment target still require owner confirmation.
- The existing deploy workflow builds the web artifact but does not perform an automatic Vercel/hosting promotion; production deployment should remain a deliberate, credentialed release step.
- Store build warnings for legacy `<a>` links remain non-blocking and should be cleaned up in the next UI quality pass.
