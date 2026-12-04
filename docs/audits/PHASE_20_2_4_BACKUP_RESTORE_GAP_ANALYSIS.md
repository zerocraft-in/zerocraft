# ZeroCraft Admin — Phase 20.2.4 Backup and Restore Gap Analysis

## Observed evidence

The Phase 20.2.3 dashboard inspection showed `LAST BACKUP — No backups` for both verified production projects:

- Platform: `zerocraft-platform` / `dmykyvgmhvhcjzostsjp`
- Commerce: `zerocraft-commerce` / `kaadbsbcvcmcvzgbnjkz`

This is a dashboard status observation only. It does not prove that no backup, PITR, provider snapshot, organization-level export, or disaster-recovery mechanism exists. No backup settings were changed and no backup or restore was performed.

## Classification

| Check | Platform | Commerce | Status |
|---|---|---|---|
| Dashboard-listed backup | No backups shown | No backups shown | PASS — observation only |
| Retention policy | Not supplied | Not supplied | NOT VERIFIED |
| PITR/recovery window | Not supplied | Not supplied | NOT VERIFIED |
| Backup coverage | Not supplied | Not supplied | NOT VERIFIED |
| Auth/Storage coverage | Not supplied | Not supplied | NOT VERIFIED |
| Restore capability | Not supplied | Not supplied | NOT VERIFIED |
| Last restore-test evidence | Not supplied | Not supplied | NOT VERIFIED |
| Isolated restore-test environment | Not supplied | Not supplied | NOT VERIFIED |
| Approved RPO/RTO | Not supplied | Not supplied | NOT VERIFIED |
| Responsible operator | Not supplied | Not supplied | NOT VERIFIED |

## Minimum human/operator evidence required

For each project, the authorized database/operations owner must record, without sharing secrets or personal data:

1. Provider or organization backup mechanism name and the project it covers.
2. Latest successful backup/snapshot timestamp, timezone, and completion status.
3. Retention period and deletion/expiry behavior.
4. PITR availability, recovery window, and whether it covers the required database objects.
5. Coverage for schema, table data, database roles/policies, Auth configuration/data, Storage objects/metadata, and any external payment or file systems that are not included in a database backup.
6. Restore permissions, required approvals, and the named responsible operator.
7. Most recent restore test timestamp, isolated destination, source backup identifier redacted as needed, and validation result.
8. Approved recovery point objective (RPO) and recovery time objective (RTO), with evidence they meet the business requirement.
9. Documented rollback/cleanup of the isolated restore test, without touching production.

## Human review procedure

The operator should review the Supabase project backup/PITR controls and the organization’s independent recovery controls separately. They must not create a backup or restore a project as part of this audit. Record `NOT VERIFIED` when a control is not visible or cannot be evidenced.

Do not treat “No backups” as proof of data loss or as proof that recovery is impossible. Conversely, do not treat an undocumented external export or an untested snapshot as restore readiness.

## Gate impact

Backup/restore readiness remains a release blocker. No migration, ownership backfill, RLS change, or production deployment should proceed until recovery evidence and an isolated restore test are approved by the responsible operator.
