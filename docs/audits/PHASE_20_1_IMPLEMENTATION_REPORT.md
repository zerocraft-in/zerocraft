# ZeroCraft Admin — Phase 20.1 Implementation Report

## Final decision

**PHASE 20.1 PARTIALLY COMPLETE**

The remediation design and application-boundary analysis are complete. No database operation, migration, RLS modification, ownership backfill, role change, environment change, or deployment was performed. No production data was accessed.

## Deliverables

| Deliverable | Status |
|---|---|
| Service-role remediation inventory | PROPOSED — HUMAN APPROVAL REQUIRED |
| Authorization remediation design | BLOCKED — OWNERSHIP DECISION REQUIRED |
| Platform RLS migration proposal | PROPOSED — HUMAN APPROVAL REQUIRED |
| Commerce RLS migration proposal | PROPOSED — HUMAN APPROVAL REQUIRED |
| Database function remediation | PROPOSED — HUMAN APPROVAL REQUIRED |
| Ownership decision register | BLOCKED — OWNERSHIP DECISION REQUIRED |
| Application implementation | NOT IMPLEMENTED — safe boundary depends on approved membership semantics |

## Locally fixed application code

**None.** The audit confirmed that replacing service-role clients or changing Studio role resolution before membership provisioning and ownership decisions are approved could either lock out valid operators or authorize the wrong tenant. No speculative security change was made.

## Confirmed proposal items

- Bind every Platform row policy to the row workspace and caller membership.
- Bind every Commerce row policy to the row store and caller membership.
- Add role-specific write predicates and WITH CHECK protections.
- Derive atomic-function callers from auth.uid().
- Correct the undeclared v_target_role migration defect.
- Add parent-child tenant constraints.
- Make Store settings scope mandatory.
- Add exact membership guards before all service-role reads and writes.

## Testing

Because no application source was changed, no new regression tests were added. The unchanged Admin baseline was rerun:

| Check | Result |
|---|---|
| TypeScript | PASS |
| ESLint | PASS; Next.js deprecation notice only |
| Vitest | PASS — 8 files, 122 tests |
| Production build | PASS — 39 routes |

Required future security tests are documented in the authorization and migration proposals:

- workspace membership and cross-workspace denial
- store membership and cross-store denial
- owner/manager/staff boundaries
- missing membership and unauthenticated access
- forged caller IDs against atomic functions
- service-role isolation and target-tenant checks
- parent-child consistency

## Safety

- Production database: untouched.
- Staging database: not connected.
- SQL/migrations: not executed.
- RLS: not changed.
- Ownership: not backfilled.
- Roles: not changed.
- Environment variables: not changed.
- Deployment: not performed.
- AI/Anthropic: remains deferred.

## Remaining blockers

1. Human approval of the canonical Platform and Commerce membership model.
2. Read-only database evidence for NULL ownership and parent-child mismatches.
3. Explicit decisions for project_templates, public catalog content, default store/workspace owners, and multi-store membership.
4. Backup/restore evidence and isolated migration dry runs.
5. Approved implementation of the application authorization boundary.

See the companion documents in docs/audits for the complete proposals and register.
