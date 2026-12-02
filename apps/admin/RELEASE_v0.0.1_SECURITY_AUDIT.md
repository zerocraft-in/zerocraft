# ZeroCraft Admin v0.0.1 Security Audit

Status: **BLOCKED — DATABASE / OWNERSHIP**

## Source findings

- Service-role client initialization exists in `packages/database/src/platform/index.ts`, `packages/database/src/commerce/index.ts`, and `apps/admin/lib/auth/admin-client.ts`.
- Those clients are used by server permissions, settings, membership, blog, dashboard, and account paths. Static review shows application authorization is relied upon in these paths; service-role access does not validate PostgreSQL RLS.
- Migration source contains the expected platform app-settings notification INSERT and UPDATE policies in `20261204000002_platform_app_settings_rls_correction.sql`.
- Migration inventory is 24 platform + 14 commerce files.

## Limitations and severity

| Finding | Severity | Result |
|---|---:|---|
| Real PostgreSQL RLS and tenant isolation not exercised | High | BLOCKED; requires verified staging |
| Existing workspace/store ownership assumptions unresolved | High | BLOCKED; requires data evidence |
| Service-role paths require authenticated integration testing | High | Not proven by mocked tests |
| Static migration policy review | Informational | Completed; not database validation |

No credentials were printed or exposed. No database was contacted.
