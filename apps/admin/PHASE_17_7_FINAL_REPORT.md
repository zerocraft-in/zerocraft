# ZEROCRAFT ADMIN — PHASE 17.7 FINAL REPORT

## Final Decision

**BLOCKED — OWNERSHIP MAPPING**

No database operations are authorized by this phase. Staging validation cannot proceed until actual record ownership is verified and mapped.

---

## 1. Migration Inventory Summary

| Project | Actual Files | Previously Reported | Discrepancy |
|---------|--------------|---------------------|-------------|
| Platform | 24 | 21 (Phase 17.5) / 24 (Phase 17.6) | Phase 17.5 undercounted by 3 |
| Commerce | 14 | 20 (Phase 17.5) / 15 (Phase 17.6) | Both reports overcounted |
| **Overall** | **38** | **41 / 44** | Both reports overcounted |

**No duplicate timestamps.** **No duplicate filenames.** **All migrations chronologically ordered.** **All cross-references resolve to existing files.**

Full inventory: See `PHASE_17_7_MIGRATION_INVENTORY_AUDIT.md`.

---

## 2. SQL Security Audit Summary

Three Phase 17.6 security migrations were audited:

### 2.1 Studio Atomic Last-Owner Protection (`20261204000001`)
| Check | Status |
|-------|--------|
| SECURITY DEFINER | PASS |
| `search_path = ''` | PASS |
| Schema-qualified references | PASS |
| PUBLIC execution revoked | PASS |
| EXECUTE granted to authenticated only | PASS |
| Caller membership verified | PASS |
| Caller role verified (owner/admin) | PASS |
| Target membership validated | PASS |
| Advisory lock before owner-count check | PASS |
| Lock + mutation in same transaction | PASS |
| No bypass path | PASS |

**Status:** Source-level verified. Database-level verification pending.

### 2.2 Platform app_settings RLS Correction (`20261204000002`)
| Check | Status |
|-------|--------|
| Old permissive policies dropped | PASS |
| `split_part(key, '.', 1)` for workspace slug | PASS |
| SELECT policy correct | PASS |
| ALL policy correct | PASS |
| Notification SELECT policy added | PASS |
| **Notification INSERT/UPDATE policies MISSING** | **FAIL — CRITICAL** |
| NULL workspace settings not globally visible | PASS |

**Critical Finding:** The correction migration drops the old INSERT and UPDATE policies for `account.notifications.*` keys but does NOT recreate them. The replacement ALL policy requires `workspace_id IS NOT NULL`, which excludes notification preferences (workspace_id IS NULL). After applying this migration, `saveNotificationPreferencesAction()` will fail with an RLS violation.

**Required Fix:** Recreate INSERT and UPDATE policies for notification preferences in the correction migration.

### 2.3 Commerce store_members RLS Limit 1 Removal (`20261204000003`)
| Check | Status |
|-------|--------|
| No arbitrary `LIMIT 1` | PASS |
| Caller checked against actual target store | PASS |
| Cross-store access prevented | PASS |
| RLS recursion safe | PASS |
| No SECURITY DEFINER helpers | N/A |

**Status:** Source-level verified. Database-level verification pending.

Full details: See `PHASE_17_7_SQL_SECURITY_AUDIT.md`.

---

## 3. Ownership Risk Register Summary

| Risk ID | Risk | Severity | Status |
|---------|------|----------|--------|
| OR-01 | Platform `workspace_id` columns not backfilled (5 tables: clients, blog_posts, support_tickets, project_templates, invoices) | High | UNRESOLVED |
| OR-02 | Commerce default-store backfill assumes single-store ownership | Medium | UNRESOLVED |
| OR-03 | Commerce `app_settings` rows have NULL `store_id` | Low | UNRESOLVED |
| OR-04 | Missing composite FKs for parent-child tenant integrity | Low | UNRESOLVED |
| OR-05 | `created_by` column existence unverified for platform tables | High | REQUIRES MANUAL REVIEW |

**Critical:** Actual record ownership remains unknown. No ownership mappings have been invented or backfilled. Database-level validation cannot proceed without ownership evidence.

Full details: See `PHASE_17_7_OWNERSHIP_RISK_REGISTER.md`.

---

## 4. Documentation Reconciliation

### Reports Created/Updated

| Report | Status | Basis |
|--------|--------|-------|
| `PHASE_17_6_FINAL_SECURITY_REMEDIATION_REPORT.md` | PARTIALLY INVALIDATED | Claims notification INSERT/UPDATE policies exist — they are dropped by correction migration without recreation |
| `PHASE_17_6_DATA_OWNERSHIP_MAPPING_PLAN.md` | PARTIALLY VALID | Ownership mapping plan is correct but actual ownership remains unknown |
| `PHASE_17_7_MIGRATION_INVENTORY_AUDIT.md` | SOURCE-LEVEL VERIFIED | Based on actual file enumeration |
| `PHASE_17_7_SQL_SECURITY_AUDIT.md` | SOURCE-LEVEL VERIFIED | Based on static source inspection |
| `PHASE_17_7_OWNERSHIP_RISK_REGISTER.md` | SOURCE-LEVEL VERIFIED | Based on schema inspection |

### Classification of Claims

| Claim | Classification | Basis |
|-------|---------------|-------|
| Migration counts (24 platform, 14 commerce) | Source-level verified | Actual file enumeration |
| Studio atomic last-owner functions correct | Source-level verified | Static source inspection |
| Platform app_settings RLS correction | Source-level partially verified | Missing INSERT/UPDATE notification policies identified |
| Commerce store_members RLS limit 1 removal | Source-level verified | Static source inspection |
| Platform NULL workspace_id tables | Source-level partially verified | Schema not fully inspected (created_by column existence unverified) |
| Commerce default-store backfill assumption | Database-level unverified | Cannot verify without database access |

---

## 5. Local Verification Results

| Check | Result |
|-------|--------|
| TypeScript strict (`tsc --noEmit`) | PASS (0 errors) |
| ESLint (`next lint`) | PASS (0 warnings, 0 errors) |
| Vitest (`vitest run`) | PASS (109/109 tests) |
| Production build (`next build`) | PASS (39 pages) |

**Important:** Passing local checks do NOT prove PostgreSQL RLS enforcement or transaction safety. Database-level verification requires staging credentials.

---

## 6. Blocking Issues

### B1 — Ownership Mapping (BLOCKER)
Actual record ownership is unknown for:
- 5 platform tables with NULL `workspace_id` (clients, blog_posts, support_tickets, project_templates, invoices)
- Commerce `app_settings` with NULL `store_id`
- All commerce records backfilled to default store (assumption unverified)

**Required before staging:** Manual ownership review and assignment for all NULL-ownership records.

### B2 — Source Security Finding (BLOCKER)
The platform app_settings correction migration drops INSERT/UPDATE policies for `account.notifications.*` keys without recreating them. After applying, `saveNotificationPreferencesAction()` will fail with an RLS violation.

**Required before staging:** Add INSERT and UPDATE policies for notification preferences to the correction migration.

### B3 — Migration Inventory Discrepancies (INFORMATIONAL)
Reported counts (21/20/41/44) do not match actual counts (24/14/38). Documentation must be updated.

---

## 7. Staging Prerequisites Checklist

| Prerequisite | Status |
|-------------|--------|
| Staging Supabase credentials provided via secure channel | PENDING |
| Staging database backup taken | PENDING |
| Migration plan reviewed (44 migrations total) | COMPLETE (this audit) |
| Existing-data ownership mapping reviewed | COMPLETE (ownership risk register) |
| Staging-only credentials configured | PENDING |
| RLS and cross-tenant test plan defined | PENDING |
| Rollback strategy documented (restore from backup) | COMPLETE |
| Explicit human approval obtained | PENDING |
| Source security finding (notification INSERT/UPDATE) fixed | PENDING |
| Ownership mapping completed for all NULL-ownership records | PENDING |

---

## 8. Final Decision

**BLOCKED — OWNERSHIP MAPPING**

Actual record ownership remains unknown for the majority of existing database records. No ownership mappings have been invented or backfilled. Database-level validation cannot proceed without ownership evidence.

Additionally, a source security finding was identified: the platform app_settings correction migration drops INSERT/UPDATE policies for notification preferences without recreating them, which will cause `saveNotificationPreferencesAction()` to fail after migration.

**Do not apply migrations, connect to a database, or deploy.**
