# ZEROCRAFT ADMIN — PHASE 18.1 STAGING BACKUP RESTORE CHECKLIST

## Executive Summary

This document defines the backup and restore requirements for staging validation. No backup has been taken and no restore procedure has been tested. All items below are PENDING and require explicit action before staging validation can proceed.

## 1. Backup Readiness Checklist

| Prerequisite | Status | Evidence | Owner | Due Date |
|-------------|--------|----------|-------|----------|
| Staging database backup taken (platform) | PENDING | No evidence found | | |
| Staging database backup taken (commerce) | PENDING | No evidence found | | |
| Backup timestamp documented | PENDING | No backup logs found | | |
| Backup scope covers platform project | PENDING | No scope documentation found | | |
| Backup scope covers commerce project | PENDING | No scope documentation found | | |
| Backup location documented | PENDING | No backup location found | | |
| Restore procedure documented | PENDING | No restore procedure found | | |
| Restore verification performed | PENDING | No restore test evidence found | | |
| Responsible operator identified | PENDING | No operator contact found | | |

---

## 2. Backup Requirements

### 2.1 Platform Database Backup

| Requirement | Status | Notes |
|-------------|--------|-------|
| Full database dump of platform Supabase project | PENDING | |
| Include all schemas (public, auth, storage) | PENDING | |
| Include all extensions | PENDING | |
| Include RLS policies | PENDING | |
| Include SECURITY DEFINER functions | PENDING | |
| Backup stored in secure, access-restricted location | PENDING | |
| Backup encryption at rest | PENDING | |
| Backup retention period defined | PENDING | |

### 2.2 Commerce Database Backup

| Requirement | Status | Notes |
|-------------|--------|-------|
| Full database dump of commerce Supabase project | PENDING | |
| Include all schemas (public, auth, storage) | PENDING | |
| Include all extensions | PENDING | |
| Include RLS policies | PENDING | |
| Include SECURITY DEFINER functions | PENDING | |
| Backup stored in secure, access-restricted location | PENDING | |
| Backup encryption at rest | PENDING | |
| Backup retention period defined | PENDING | |

---

## 3. Restore Procedure Checklist

| Step | Description | Status | Verified By | Date |
|------|-------------|--------|-------------|------|
| 1 | Verify backup integrity (checksums match) | PENDING | | |
| 2 | Provision staging database instance | PENDING | | |
| 3 | Restore platform database from backup | PENDING | | |
| 4 | Restore commerce database from backup | PENDING | | |
| 5 | Verify row counts match backup | PENDING | | |
| 6 | Verify RLS policies are present | PENDING | | |
| 7.1 | Verify SECURITY DEFINER functions exist | PENDING | | |
| 7.2 | Verify SECURITY DEFINER functions have correct search_path | PENDING | | |
| 8 | Verify application can connect to restored database | PENDING | | |
| 9 | Verify application can read/write data | PENDING | | |
| 10 | Document restore completion | PENDING | | |

---

## 3. Restore Verification Checklist

| Verification Item | Method | Status | Result |
|-------------------|--------|--------|----------|
| Row counts match backup | `SELECT count(*) FROM table` for each table | PENDING | |
| RLS policies present | `\dp` or `SELECT * FROM pg_policies` | PENDING | |
| SECURITY DEFINER functions present | `SELECT * FROM pg_proc WHERE prosecdef` | PENDING | |
| Application read works | Query settings table as authenticated user | PENDING | |
| Application write works | Update a settings row as authenticated user | PENDING | |
| Cross-workspace isolation works | Query workspace A data as workspace B member | PENDING | |

---

## 4. Rollback Decision Authority

| Role | Name | Contact | Authority |
|------|------|---------|-----------|
| Responsible Operator | | | PENDING |
| Engineering Lead | | | PENDING |
| Product Owner | | | PENDING |

**No responsible operator has been identified.** This must be resolved before staging validation.

---

## 5. Emergency Contact / Responsible Operator

| Role | Name | Email | Phone | Slack |
|------|------|-------|-------|-------|
| Responsible Operator | | | | PENDING |
| Engineering Lead | | | | PENDING |
| Database Administrator | | | | PENDING |

**No responsible operator has been identified.** This is a blocking item.

---

## 6. Rollback Procedure

If a migration fails or causes data corruption:

1. **Stop** all application traffic to the staging database.
2. **Identify** the failed migration and its effects.
3. **Restore** the staging database from the pre-migration backup.
4. **Verify** the restore by checking row counts and RLS policies.
5. **Document** the failure and its cause.
6. **Fix** the migration source file.
7. **Re-apply** migrations in chronological order.
8. **Re-verify** with read-only SQL audit.

**Note:** No rollback scripts exist. All migrations are forward-only. The only recovery path is backup restoration.

---

## 7. Open Questions

| Question | Status | Owner | Due Date |
|----------|--------|-------|----------|
| Who is the responsible operator for staging database operations? | PENDING | | |
| Where will backups be stored? | PENDING | | |
| What is the backup retention period? | PENDING | | |
| Who approves migration application to staging? | PENDING | | |
| Who performs the restore in case of failure? | PENDING | | |

---

## 8. Conclusion

**Backup and rollback readiness: NOT READY**

No backup evidence was found in the repository. No restore procedure was documented. No responsible operator was identified. All migrations are forward-only, meaning the only recovery path is backup restoration — which cannot be verified without a backup.

**Do not apply migrations to staging until backup and rollback readiness are verified.**
