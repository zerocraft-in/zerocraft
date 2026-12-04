# ZeroCraft Admin — Phase 19.1.2 Preview Identity Report

## Decision

**BLOCKED — HUMAN PROJECT IDENTITY CONFIRMATION REQUIRED**

No deployment was created. Preview isolation cannot be proven from the currently accessible Vercel configuration because the two Supabase URL values are masked and no explicitly verified staging project references were supplied by the human operator.

## Scope and safety

This was a read-only inspection of the Vercel project environment-variable page. No environment values or scopes were changed; no deployment, database connection, migration, write, RLS change, ownership backfill, or production infrastructure change was performed.

Repository state at inspection:

- Branch: `main`
- Current HEAD: `878798a17c65ccf853afd58f1eea053f60060615`
- Remediation commit under review: `dde3041d88df0d1ca06821fbee7256f29ec78f17`
- Existing uncommitted documentation reorganization was preserved.

## Vercel configuration findings

| Check | Result | Evidence |
|---|---|---|
| Vercel project | PASS | Project `zerocraft-admin` under team `zerocraft studio` was opened read-only. |
| Required variable names present | PASS | All nine requested names were visible in the Project environment-variable list. |
| Preview scope present | PASS | Each requested variable showed `Production and Preview`. |
| Secret values protected | PASS | Service-role and anon-key values remained masked; no secret value was revealed, copied, logged, or printed. |
| Platform URL value available for identity extraction | BLOCKED | `NEXT_PUBLIC_SUPABASE_URL` was present but its value was masked in the Vercel UI. No hostname or project reference was available. |
| Commerce URL value available for identity extraction | BLOCKED | `COMMERCE_SUPABASE_URL` was present but its value was masked in the Vercel UI. No hostname or project reference was available. |
| Platform Preview project reference verified | BLOCKED | No non-secret Preview project reference could be extracted. |
| Commerce Preview project reference verified | BLOCKED | No non-secret Preview project reference could be extracted. |
| Platform and Commerce are separate projects | NOT TESTED | Separation cannot be established without both URL project references. |
| Preview is isolated from Production | NOT TESTED | Isolation cannot be established without comparing Preview references with explicitly verified staging and production identities. |

## Variable inventory

The following names were visible, with `Production and Preview` scope:

- `NEXT_PUBLIC_STORE_URL`
- `NEXT_PUBLIC_WEB_URL`
- `NEXT_PUBLIC_SITE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `COMMERCE_SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `COMMERCE_SUPABASE_URL`
- `COMMERCE_SUPABASE_ANON_KEY`

Only the two public Supabase URL variables were relevant to project-identity extraction. Key values were not inspected.

## Missing evidence and exact remaining action

Human project identity confirmation is required before a Preview deployment may be considered safe:

1. The authorized human operator must provide or verify the non-secret Supabase project references for the Preview values of `NEXT_PUBLIC_SUPABASE_URL` (Platform) and `COMMERCE_SUPABASE_URL` (Commerce).
2. The operator must identify the explicitly approved staging project reference for each system and the production project reference for each system through an approved non-secret source.
3. Compare the Preview references with those approved references and record that Platform and Commerce are different projects and that neither Preview reference equals its corresponding production reference.
4. If either Preview reference is a production project, or if either identity remains unverifiable, keep Preview blocked. Do not reveal or provide API keys, service-role keys, anon keys, or complete secret values.

Project names alone are not sufficient evidence of staging isolation.

## Final status

| Gate | Status |
|---|---|
| Preview environment configuration inspected | PASS |
| Supabase URL hostnames/project references identified | BLOCKED |
| Human-verified staging identities supplied | BLOCKED |
| Platform/Commerce separation verified | NOT TESTED |
| Preview non-production isolation verified | NOT TESTED |
| Preview deployment | NOT EXECUTED |

**Final decision: BLOCKED — HUMAN PROJECT IDENTITY CONFIRMATION REQUIRED**
