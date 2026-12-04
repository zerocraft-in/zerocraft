# Zerocraft Admin Setup Report

Date: 2026-12-04
Branch: `codex-admin-release-hardening`

## Completed

- Created a dedicated review branch without deleting existing audit material.
- Removed only the generated `apps/admin/.next` directory and regenerated it.
- Removed the build-time `next/font/google` dependency so builds do not require
  network access to `fonts.googleapis.com`; the existing CSS system-font fallback
  remains active.
- TypeScript verification passed with `tsc --noEmit`.
- Vitest passed: 13 files, 247 tests.
- Local mock-mode browser QA passed for `/`, `/studio/dashboard`,
  `/store/dashboard`, `/settings/studio/general`, `/settings/store/warehouses`,
  and `/settings/account`.
- Production build compiled successfully and produced `.next/BUILD_ID` after
  running with filesystem access. Next emitted only webpack cache-size warnings.

## Review scope

Only application source, tests, migration SQL, shared auth code, and this report
are candidates for the review commit. Existing phase reports, evidence packs,
helper scripts, root report deletions, and unrelated untracked documents remain
unstaged and untouched.

## Not complete / blocked

- Authenticated staging QA: no isolated staging URL and test account are defined.
- Runtime RLS validation: no isolated database or approved test matrix execution.
- Backup/restore verification: no approved backup evidence or restore drill.
- Production migration: prohibited until ownership, operator, recovery, and exact
  migration-sequence approvals are recorded.
- Vercel preview verification for this review branch: cannot be confirmed until
  the curated commit is pushed and a preview deployment is created.

## Supabase decision gate

The current decision register records 24 decisions, with only PH26-D06 marked as
approved at the architecture level. PH26-D01..D05, PH26-D07..D14, P38-D14..D16,
and P39A-D01..D08 remain unresolved. These decisions affect tenant ownership,
settings keys, multi-store membership, function grants, isolated test target,
backup operator, and recovery objectives.

## Next gate

Push the curated review commit, run the Vercel preview smoke test, obtain the
staging database/account and recovery approvals, then execute runtime RLS tests.
Only after those gates pass should production migration be considered.
