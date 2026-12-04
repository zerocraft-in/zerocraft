# ZeroCraft documentation

This directory is the canonical home for project documentation. Keep repository root limited to product entry points and workspace/tooling configuration.

## Structure

```text
docs/
├── current/              Current verified project status and implementation docs
├── archive/              Local-only historical material; never used as release truth
├── adr/                 Architecture decision records
├── api/                 API and integration contracts
├── architecture/        System and data architecture
├── audits/              Security and configuration audits
├── deployment/          Deployment runbooks and environment guidance
├── phases/              Phase-based engineering records
├── releases/            Release notes and release evidence
└── reports/
    ├── admin/
    │   ├── deployment/   Admin deployment and readiness reports
    │   └── qa/           Live QA and route-test reports
    └── infrastructure/  GitHub, Cloudflare, and Supabase verification
```

## Current report indexes

- [Current Admin setup](./current/admin-setup.md)
- [Security implementation](./current/security-implementation.md)

- [Admin deployment reports](./reports/admin/deployment/)
- [Admin live QA reports](./reports/admin/qa/PHASE_19_PRODUCTION_LIVE_QA_REPORT.md)
- [Infrastructure reports](./reports/infrastructure/)
- [Audits](./audits/)

## Source-of-truth rule

`docs/current/` and the architecture/deployment runbooks are the active source of truth. Historical phase evidence is retained only under `docs/archive/` for traceability and must not be used to approve a deployment. Generated output such as `.next/`, Playwright reports, test results, and Supabase temporary state is ignored and should never be committed.

## Documentation rules

- Do not store secrets, tokens, cookies, or production database values in documentation.
- Use a descriptive category and stable filename for new reports.
- Link to files under `docs/` instead of adding new report files to the repository root.
- Keep phase evidence immutable; record follow-up decisions in a new report or add an explicit dated revision.

