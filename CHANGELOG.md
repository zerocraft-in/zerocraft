# Changelog

All notable ZeroCraft changes are recorded here. The project follows [Semantic Versioning](https://semver.org/):

- `MAJOR` — incompatible product or API changes
- `MINOR` — backward-compatible features
- `PATCH` — backward-compatible fixes, security hardening, and documentation-only releases

## [0.3.1] - 2026-12-05

### Added

- Centralized project documentation under `docs/` with current, audit, deployment, QA, and infrastructure sections.
- Supabase migration, advisor, drift, and cross-tenant RLS release gates.
- GitHub Actions security workflow for pull requests targeting `main`.
- Staging environment template and permanent Playwright tenant-isolation coverage.

### Security

- Added explicit server-side `supabase.auth.getUser()` validation before session RPC calls.
- Preserved least-privilege session RPC ACLs and documented the intentional Auth advisor exceptions.
- Added generated-artifact and local audit-archive ignore rules.

### Maintenance

- Removed temporary repair scripts and generated QA artifacts from the project tree.
- Standardized the release branch flow around `main`.

## [0.3.0] - Previous release

The previous release baseline is retained in Git history.
