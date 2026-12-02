# ZeroCraft Admin v0.0.1

Release status: **NOT RELEASED — BLOCKED**

## Verification snapshot

- TypeScript: PASS
- ESLint: PASS
- Vitest: 116/116 PASS
- Production build: PASS (39 routes)

## Known limitations

Database-level RLS, tenant isolation, actual production-schema compatibility, staging backup/restore, GitHub identity, Vercel configuration, deployment, and live smoke tests remain unverified. Ownership mappings must not be inferred or backfilled automatically.

## Environment variable names

See `.env.example` and `apps/admin/.env.example`; values are intentionally omitted.

This note records a blocked candidate release and does not claim deployment, migration, or production readiness.
