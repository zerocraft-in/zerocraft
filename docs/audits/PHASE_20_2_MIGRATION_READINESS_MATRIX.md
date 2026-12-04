# ZeroCraft Admin — Phase 20.2 Migration Readiness Matrix

## Status

**BLOCKED — INSUFFICIENT EVIDENCE**

This matrix describes readiness only. No migration was edited or executed.

| Proposal | Dependencies | Preconditions | Data validation | Expected impact | Rollback strategy | Staging requirement | Status |
|---|---|---|---|---|---|---|---|
| Platform row-bound RLS | Canonical workspace membership and role model | Owner/member seed decision; policies reviewed; RLS test identities | NULL workspace, invalid workspace FKs, cross-workspace rows | Existing reads/writes may become denied; cross-tenant exposure is reduced | Restore snapshot or apply reviewed forward policy correction; do not edit applied history | Isolated Platform restore, RLS matrix, negative tests | BLOCKED — OWNERSHIP DECISION REQUIRED |
| Platform ownership NOT NULL/constraints | Human mapping for every NULL row | Complete evidence inventory and approved mappings | NULL counts, direct creator/actor evidence, parent consistency | Rows without evidence may be quarantined; inserts become stricter | Forward rollback migration only if safe; restore for destructive constraint failure | Dry run with representative orphan cases | BLOCKED — DATABASE EVIDENCE REQUIRED |
| Commerce store-bound RLS | Store cardinality decision; catalog visibility decision | Default store decision; store membership seed; role matrix | NULL/default store rows, cross-store mismatches, public policy scope | Customer/catalog visibility and writes change | Restore or reviewed forward policy correction | Isolated Commerce restore and cross-store tests | BLOCKED — OWNERSHIP DECISION REQUIRED |
| Commerce parent constraints | Approved composite key/trigger design | Clean or quarantined mismatches; scoped uniqueness decision | Order-item/product/order, payment/order, movement/product/warehouse checks | Invalid future combinations rejected; writes may fail until app is updated | Forward constraint removal only under approval or restore | Concurrency and negative parent tests | BLOCKED — DATABASE EVIDENCE REQUIRED |
| Store settings scope | Mandatory store_id decision | No legacy unscoped settings writes; key/store mapping | NULL app_settings.store_id and key prefix mismatches | Legacy settings access may fail closed | Forward compatibility migration or restore | Settings read/write tests across stores | BLOCKED — OWNERSHIP DECISION REQUIRED |
| Atomic owner-function correction | Function history and deployment state | Decide forward correction versus unapplied-file fix | Migration history; function signature/grants; forged caller tests | Member role/removal behavior becomes stricter | Forward function replacement; restore if deployment fails | SECURITY DEFINER, auth.uid, grant, concurrency tests | BLOCKED — DATABASE EVIDENCE REQUIRED |
| Commerce undeclared variable fix | Determine whether source migration applied | Never edit deployed history | Migration history and function existence | Unapplied migration can be corrected; applied history needs new migration | Forward correction or approved recovery | Isolated migration compile and execution test | NOT VERIFIED |

## Gate order

1. Human answers the ownership decision document.
2. Database operator supplies read-only evidence.
3. Backup/restore readiness is approved.
4. Migrations are dry-run in isolated staging.
5. Security review approves SQL and rollback.
6. Only then may production application be separately authorized.

## Prohibited in this phase

No SQL, migration, backfill, RLS change, role change, production connection, backup, restore, or deployment was performed.
