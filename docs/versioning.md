# Versioning and release process

## Source of truth

The root `package.json` `version` field is the single project version source. Do not create a second `VERSION` file or manually version individual apps unless an app is intentionally published as an independent package.

## Version rules

Use Semantic Versioning:

- Patch: fixes, security hardening, documentation, and internal maintenance.
- Minor: backward-compatible product features or public capabilities.
- Major: breaking API, schema, authentication, or deployment contract changes.

Every release must update `CHANGELOG.md` under the new version and date, then run:

```bash
pnpm version:check
pnpm typecheck
pnpm test
pnpm build
```

## Branch and tag rules

- `main` is the only permanent branch.
- Feature or review branches use `codex/` or `release/` prefixes and are deleted after merge.
- Releases are tagged from the verified `main` commit as `v<version>`, for example `v0.3.1`.
- Never move or reuse a published tag.
- Database migrations are reviewed independently; an application release does not automatically authorize production schema changes.

## Release checklist

1. Confirm the working tree is clean and the version is unique.
2. Update `CHANGELOG.md` and run `pnpm version:check`.
3. Pass typecheck, tests, build, Supabase security gates, and required preview QA.
4. Merge the reviewed branch into `main`.
5. Create and push the immutable version tag.
6. Record deployment and migration evidence under `docs/reports/`.
