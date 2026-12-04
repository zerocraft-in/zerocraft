# ZeroCraft Admin Documentation

This directory contains project-level Admin documentation. Component-specific notes stay next to their component, such as `components/ui/inputs/README.md`.

## Structure

```text
apps/admin/docs/
├── README.md
├── current/
│   └── ADMIN_DOC_EXAMPLE.md
├── phases/
│   ├── 17/       # security, tenant isolation, ownership design
│   └── 18/       # staging readiness, ownership approval, RLS, backup/restore
└── releases/
    └── v0.0.1/   # release notes, audits, smoke tests, deployment evidence
```

## Documentation rules

- Use Markdown for decisions, audits, checklists, and release evidence.
- Put phase work in `phases/<phase>/`.
- Put versioned release material in `releases/<version>/`.
- Keep one current, evidence-based status document in `current/`.
- Mark each check `PASS`, `FAIL`, `BLOCKED`, or `NOT TESTED`.
- Never include credentials, tokens, private keys, or secret values.
- Link to files using paths relative to this directory so reports remain portable.

## Current project gates

Repository-level gate reports live under the canonical root `docs/` tree because they cover Vercel, Cloudflare, GitHub, and Supabase together:

- [Final pre-deployment gate](../../../docs/reports/admin/deployment/ADMIN_FINAL_PREDEPLOYMENT_GATE_REPORT.md)
- [Production readiness](../../../docs/reports/admin/deployment/ADMIN_PRODUCTION_READINESS_REPORT.md)
- [Environment audit](../../../docs/audits/ADMIN_ENVIRONMENT_VARIABLE_AUDIT.md)
