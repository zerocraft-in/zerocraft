# Production readiness and rollback

## Release gates

- GitHub CI: lint, typecheck, build, migration replay, pgTAP, RLS smoke, cross-tenant E2E.
- Deploy: web build and Cloudflare Worker deployment.
- Production Monitor: all three production domains, CDN fonts, Worker catalog asset, security headers, missing-object isolation, and method restrictions.
- Admin system health: authenticated checks for GitHub CI, both Supabase APIs, Studio, Store, CDN, and Worker.

## Rollback

1. Revert the application commit on `main` and allow CI/Deploy to produce a new deployment.
2. In Vercel, promote the previous successful web deployment if the app build is unhealthy.
3. Keep the R2 objects in place; catalog and font assets are immutable and are not part of an application rollback.
4. If the Worker is unhealthy, redeploy the previous known-good Worker commit with the same account-scoped token.
5. Re-run `Production Monitor` and confirm all domains, CDN headers, and 404 isolation before reopening traffic.

## Known operational note

The public CDN Worker is intentionally GET-only. `HEAD` requests return `405`; the production checks use GET and verify `200`/`404` behavior instead.
