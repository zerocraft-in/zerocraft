# ZEROCRAFT ADMIN — PHASE 17.5 PRE-STAGING READINESS AUDIT REPORT

## Executive Decision

**READY FOR CONTROLLED STAGING VALIDATION — EXPLICIT APPROVAL REQUIRED**

All source-level remediations from Phases 17.2–17.4 are complete and verified. All local checks pass (TypeScript, ESLint, Vitest 93/93, production build). However, database-level RLS verification, migration application, and E2E testing require staging Supabase credentials and cannot be performed under current safety restrictions.

Do not apply migrations or connect to any database without explicit staging approval.

---

## 1. Migration-by-Migration Review

### New migrations (Phase 17.4, unapplied):

| Migration | Timestamp | Forward-Only? | Backfills Data? | Status |
|-----------|-----------|---------------|-----------------|--------|
| `20261203000001_add_store_id_to_commerce_app_settings.sql` | 20261203000001 | YES | NO — existing rows left NULL | NEW |
| `20261203000002_commerce_app_settings_rls.sql` | 20261203000002 | YES | NO | NEW |
| `20261203000003_atomic_last_owner_protection.sql` | 20261203000003 | YES | NO | NEW |
| `20261203000004_audit_log_null_workspace_visibility.sql` | 20261203000004 | YES | NO | NEW |

**Migration integrity:** All 41 migration files across platform (21) and commerce (20) have unique timestamps. No duplicates or conflicts.

### Existing migrations (pre-existing, unapplied):

All previously created migrations from Phases 17.1–17.2 remain unapplied:
- Platform: 21 migrations (20261127000001 through 20261202000001)
- Commerce: 20 migrations (20261127000001 through 20261202000001)

**Critical ownership concern:** Platform migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` columns but does NOT backfill them. Existing rows in `clients`, `blog_posts`, `support_tickets`, `project_templates`, and `invoices` will have `workspace_id = NULL`. Commerce migration `20261201000001_add_store_id_to_tables.sql` backfills all existing rows to the default store (slug='store'), assuming single-store ownership — this assumption is unverified.

No migration ownership mappings have been invented or backfilled, per safety restrictions.

---

## 2. SECURITY DEFINER and Advisory-Lock Analysis

### SECURITY DEFINER functions (new, in `20261203000003_atomic_last_owner_protection.sql`):

| Function | SECURITY DEFINER? | search_path | Schema-qualified? | EXECUTE granted to? | Caller validated inside? |
|----------|-------------------|-------------|-------------------|---------------------|--------------------------|
| `set_store_member_role_atomic` | YES | `set search_path = ''` | YES (`public.store_members`) | `authenticated` only | YES (caller role, membership, target ownership) |
| `remove_store_member_atomic` | YES | `set search_path = ''` | YES (`public.store_members`) | `authenticated` only | YES (caller role, membership, target ownership) |

### Advisory lock analysis:

Both functions acquire `pg_advisory_xact_lock(hashtext('store_member:' || p_store_id::text))` BEFORE performing the owner-count check and mutation. The lock is transaction-scoped (automatically released on commit/rollback). This ensures:

1. The advisory lock is acquired before owner-count validation ✓
2. Owner count and mutation happen in the same transaction ✓
3. Concurrent operations on the same store are serialized ✓
4. The final owner cannot be removed by concurrent requests ✓

### Error handling:

Both functions raise exceptions on:
- Caller not a member of the store
- Caller not owner/admin
- Target member not found
- Self-demotion from owner
- Self-removal
- Last owner demotion/removal

All exceptions propagate to the server action, which returns an error to the client. The invariant cannot be bypassed by error handling ✓

### Studio owner protection GAP:

Studio member actions (`updateStudioMemberRoleAction`, `removeStudioMemberAction` in `members-actions.ts`) still use client-side check-then-mutate:
- `isLastStudioOwner()` is called, then `platform.from('profiles').update()` or `admin.auth.admin.deleteUser()` is called separately
- No transaction or advisory lock wraps the check-mutate sequence
- TOCTOU race possible: two concurrent requests could both pass the last-owner check

**This is a remaining finding.** Studio owner protection does NOT have atomic protection like store members do.

---

## 3. Effective RLS Policy Inventory

### Platform app_settings (`20261202000001_app_settings_workspace_id.sql`):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Workspace members can read workspace app settings" | `workspace_id IS NOT NULL` AND workspace membership |
| ALL | "Workspace admins can manage workspace app settings" | `workspace_id IS NOT NULL` AND owner/admin AND `w.slug = key::text` |
| INSERT | "Users add their own notification preferences" | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |
| UPDATE | "Users update their own notification preferences" | `key = 'account.notifications.' || auth.uid()::text` AND `workspace_id IS NULL` |
| DELETE | None | — |

**Finding:** The ALL policy checks `w.slug = key::text`. For key = 'studio.general', this compares workspace slug 'studio' to 'studio.general' — they don't match. This means RLS would reject upserts for studio/store settings keys. This is a **pre-existing issue**, not introduced by Phase 17.4.

**Finding:** There is no SELECT policy for `account.notifications.*` rows where `workspace_id IS NULL`. Users can INSERT/UPDATE their own notification preferences but cannot SELECT them via RLS. This is a **pre-existing issue**.

### Commerce app_settings (`20261203000002_commerce_app_settings_rls.sql`):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Store members can read store app settings" | `store_id IS NOT NULL` AND store membership |
| ALL | "Store owners/admins can manage store app settings" | `store_id IS NOT NULL` AND owner/admin AND store membership |
| INSERT | None (covered by ALL) | — |
| DELETE | None (covered by ALL) | — |

The permissive policy "Store members can manage app settings" was dropped ✓

### store_members (`20261202000001_store_members_security.sql`):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Store members can view store members" | Same-store membership |
| ALL | "Store owners/admins can manage store members" | Owner/admin + same store + `LIMIT 1` store resolution |

**Finding:** The ALL policy uses `LIMIT 1` without `ORDER BY` for store resolution — non-deterministic for multi-store users. This is a pre-existing limitation.

### audit_logs (`20261203000004_audit_log_null_workspace_visibility.sql`):

| Operation | Policy | Condition |
|-----------|--------|-----------|
| SELECT | "Workspace members can view audit logs" | `workspace_id IS NULL AND actor_id = auth.uid()` OR workspace membership |
| INSERT | "Authenticated users can insert their own audit logs" | `actor_id = auth.uid()` |

**Finding:** NULL-workspace rows are visible only to the actor ✓

---

## 4. Existing-Data Ownership Risks

### Platform (NULL workspace_id):

| Table | Backfill | Risk |
|-------|----------|------|
| clients | NULL (none) | Existing rows inaccessible via new RLS |
| blog_posts | NULL (none) | Existing posts inaccessible |
| support_tickets | NULL (none) | Existing tickets inaccessible |
| project_templates | NULL (none) | Existing templates inaccessible |
| invoices | NULL (none) | Existing invoices inaccessible |
| app_settings | Backfilled to studio/store by key prefix | studio.* → studio workspace, store.* → store workspace |
| audit_logs | NULL (user-scoped) | NULL rows visible only to actor (new policy) |

### Commerce (default-store backfill):

| Table | Backfill | Risk |
|-------|----------|------|
| products | Default store (slug='store') | Assumes single-store ownership |
| orders | Default store | Assumes single-store ownership |
| store_customers | Default store | Assumes single-store ownership |
| warehouses | Default store | Assumes single-store ownership |
| store_members | Default store | Assumes single-store ownership |
| inventory_movements | Default store | Assumes single-store ownership |
| payments | Default store | Assumes single-store ownership |
| app_settings | NULL (none, new column) | Existing rows inaccessible via store-scoped RLS |

**Critical:** Commerce default-store backfill assumes all existing commerce data belongs to one store. This is unverified. No migration ownership mapping should be assumed correct without evidence.

### Parent-child ownership integrity:

- `orders` → `order_items`: Both have `store_id`. Consistent.
- `products` → `inventory_movements`: Both have `store_id`. Consistent.
- `payments` → `orders`: Both have `store_id`. Consistent.
- `warehouses` → `inventory_movements`: Both have `store_id`. Consistent.
- `stores` → `store_members`: `store_members.store_id` references `stores.id`. Consistent.

Schema-level integrity is consistent, but data-level correctness depends on the default-store backfill assumption.

---

## 5. Test Classification and Results

### Test inventory (93 total, all passing):

| File | Tests | Type | Exercises Real Auth Logic? | Covers Cross-Tenant? | Covers Concurrency? |
|------|-------|------|---------------------------|---------------------|---------------------|
| `tests/unit/permissions.test.ts` | 28 | Unit (pure functions) | NO | NO | NO |
| `tests/unit/validate.test.ts` | 19 | Unit (pure functions) | NO | NO | NO |
| `tests/unit/blog-schema.test.ts` | 8 | Unit (schema validation) | NO | NO | NO |
| `tests/unit/idor-remediation.test.ts` | 22 | Unit (mocked DB) | YES (authorization logic) | YES (cross-store/workspace) | NO (mocked) |
| `tests/unit/tenant-isolation.test.ts` | 16 | Unit (mocked DB) | YES (authorization logic) | YES (cross-store) | NO (mocked) |

### Classification:

- **Tests exercising real application authorization logic:** 38 tests (idor-remediation + tenant-isolation)
- **Mocked Supabase tests:** 93 tests (all tests use mocked clients)
- **Tests exercising actual PostgreSQL RLS:** 0 tests (no database connection)
- **Tests exercising real transaction/concurrency behavior:** 0 tests (no database connection)

**Important:** None of the 93 tests verify database-level RLS enforcement. All authorization logic is tested against mocked clients. Atomic last-owner protection (advisory locks) cannot be tested without a live PostgreSQL database.

---

## 6. Remaining Findings

| # | Finding | Severity | Location | Phase |
|---|---------|----------|----------|-------|
| 1 | Studio last-owner protection uses client-side check-then-mutate (TOCTOU) | Medium | `members-actions.ts:updateStudioMemberRoleAction`, `removeStudioMemberAction` | 17.4 gap |
| 2 | Platform app_settings ALL policy checks `w.slug = key::text` which fails for keys like 'studio.general' | Medium | `20261202000001_app_settings_workspace_id.sql` | Pre-existing |
| 3 | Platform app_settings no SELECT policy for account.notifications.* where workspace_id IS NULL | Low | `20261202000001_app_settings_workspace_id.sql` | Pre-existing |
| 4 | Commerce default-store backfill assumes single-store ownership | Medium | `20261201000001_add_store_id_to_tables.sql` | Pre-existing |
| 5 | Platform workspace_id columns not backfilled (5 tables) | High | `20261201000001_add_workspace_id_to_tables.sql` | Pre-existing |
| 6 | store_members RLS uses LIMIT 1 without ORDER BY | Low | `20261202000001_store_members_security.sql` | Pre-existing |
| 7 | Atomic last-owner protection only for store members, not studio members | Medium | `members-actions.ts:updateStudioMemberRoleAction`, `removeStudioMemberAction` | 17.4 gap |

---

## 7. Staging Execution Prerequisites

### Checklist (all must be completed before staging):

- [ ] Independent confirmation of staging Supabase project identity (URLs, keys)
- [ ] Verified staging database backup
- [ ] Reviewed migration plan (all 41 migrations in chronological order)
- [ ] Reviewed existing-data ownership mapping (platform NULL workspace_id, commerce default-store backfill)
- [ ] Securely configured staging-only credentials (never committed to code)
- [ ] RLS and cross-tenant test plan (Store A cannot access Store B data)
- [ ] Rollback strategy (migration reversal, data restore from backup)
- [ ] Explicit human approval before execution

### Staging validation test plan:

1. Apply all 41 migrations to staging
2. Run data migration to assign workspace_id to platform records (separate from schema migrations)
3. Run E2E tests: Store A cannot read/modify/delete Store B settings
4. Run E2E tests: Last-owner protection under concurrent requests
5. Run E2E tests: NULL-workspace audit log visibility restricted to actor
6. Run E2E tests: Cross-store warehouse/blog/member operations denied
7. Verify no production data was modified

---

## Final Status

**READY FOR CONTROLLED STAGING VALIDATION — EXPLICIT APPROVAL REQUIRED**

All source-level remediations are complete. Local checks pass (TypeScript, ESLint, Vitest 93/93, production build). Database-level verification requires staging credentials and cannot be performed under current safety restrictions.

**Do not apply migrations or connect to any database without explicit staging approval.**
