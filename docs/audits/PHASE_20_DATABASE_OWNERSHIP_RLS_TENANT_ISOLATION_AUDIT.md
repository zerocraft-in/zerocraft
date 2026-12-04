# ZeroCraft Admin — Phase 20 Database Ownership, RLS & Tenant Isolation Audit

## Decision

**BLOCKED — DATABASE REMEDIATION AND OWNERSHIP DECISIONS REQUIRED**

This is a source and migration audit only. No Supabase project was connected, no SQL was executed, no migration was applied, and no production data was read or changed. AI/Anthropic integration was not inspected for implementation and remains deferred.

## Evidence scope

Audited:

- `infrastructure/platform/supabase/migrations/*.sql`
- `infrastructure/commerce/supabase/migrations/*.sql`
- `packages/database/src/platform/index.ts`
- `packages/database/src/commerce/index.ts`
- `apps/admin/lib/permissions/server.ts`
- `apps/admin/config/permissions.ts`
- `apps/admin/lib/settings/authorize.ts`
- `apps/admin/lib/settings/data.ts`
- `apps/admin/lib/settings/members-actions.ts`
- `apps/admin/lib/blog/actions.ts`
- dashboard and workspace entry pages under `apps/admin/app`

The current repository contains intentional uncommitted documentation reorganization changes; they were preserved.

## Critical findings

### P20-01 — Platform RLS does not bind rows to the member's workspace

`20261201000002_platform_rls_policies.sql` scopes `clients`, `blog_posts`, `support_tickets`, `project_templates`, and `invoices` by checking that the caller belongs to a workspace with slug `studio`, but the `USING` predicates do not compare the row's `workspace_id` to the caller's membership row. A studio member can therefore satisfy the policy for rows assigned to another workspace. The `WITH CHECK` predicate constrains new values to the studio workspace, but does not repair reads, updates, or deletes of existing rows.

Status: **FAIL**. Required action: replace each policy with a row-bound membership predicate and verify with cross-workspace SQL tests after an approved migration.

### P20-02 — Commerce RLS is not consistently store-bound

Most commerce policies were improved to compare `store_id` to a membership row, but the public active-product policy intentionally has no store predicate, and customer-owned order/customer policies use only email or `auth_user_id` without `store_id`. In a multi-store database this can expose records across stores. `app_settings` was corrected later, but the application still supports an unscoped legacy read/write path.

Status: **FAIL**. Required action: decide whether catalog data is globally public; otherwise add store-aware public policies. Add store predicates to customer-owned reads and make settings store scope mandatory.

### P20-03 — Service-role clients bypass RLS in normal Admin reads and writes

`packages/database/src/platform/index.ts` and `packages/database/src/commerce/index.ts` create admin clients with service-role keys. `apps/admin/app/page.tsx`, the Studio dashboard, and the Store dashboard query through these clients. Server actions also use them after application authorization. This means database isolation is not a defense against an application authorization bug; every caller must be proven correct before the query.

Status: **FAIL**. Required action: either move user-scoped reads to request-bound anon clients/RLS or implement and test a complete server authorization boundary before every service-role operation. Do not rely on hidden UI buttons.

### P20-04 — Workspace/store membership is not consistently the source of application authorization

`apps/admin/lib/permissions/server.ts` resolves the Studio role from global `profiles.role`, not from `workspace_members`. `hasWorkspaceAccess()` always returns `true` for any normalized role and relies on the role being non-null. The Store role is read from `store_members`, while platform workspace membership is not required by the caller resolver. The root workspace page and both dashboards perform only session checks before service-role aggregate queries.

Status: **FAIL**. Required action: define canonical membership semantics for Studio and Store, then make server authorization resolve the requested workspace/store membership and role from those records only.

### P20-05 — Atomic last-owner functions accept an unverified caller ID

The Platform and Commerce atomic functions accept `p_caller_id`/`p_caller_id`-equivalent parameters and compare membership against that parameter, but do not first enforce `p_caller_id = auth.uid()`. An authenticated caller who can invoke the function could attempt to act as another member. The functions are `SECURITY DEFINER` and executable by `authenticated`, so this must be fixed before relying on them.

Status: **FAIL**. Required action: derive the caller from `auth.uid()` inside the function, or reject any parameter that differs from `auth.uid()`, then revoke/regrant execute and test unauthorized calls.

### P20-06 — Commerce atomic removal migration contains an undeclared variable

`infrastructure/commerce/supabase/migrations/20261203000003_atomic_last_owner_protection.sql` selects into `v_target_role` in `remove_store_member_atomic`, but the declaration block does not declare `v_target_role`. The migration is not safely verifiable as executable SQL from source review.

Status: **FAIL**. Required action: correct the migration in a reviewed change and validate it in an isolated database before any production application.

### P20-07 — Parent-child ownership consistency is not enforced by constraints

`order_items` belongs to an order but has no `store_id`; its product reference is not constrained to the same store as the order. `payments` has both `order_id` and `store_id` but no composite foreign key or trigger enforcing equality. `inventory_movements` has `product_id`, `warehouse_id`, and `store_id`, but no constraint enforcing that product and warehouse belong to that store. `orders.customer_id` has no foreign key to `store_customers`. These relationships can drift even when application code is careful.

Status: **FAIL**. Required action: approve a schema design for composite keys/foreign keys or trusted constraint triggers, then validate existing data before applying.

### P20-08 — Nullable ownership and unverified backfill state remain blockers

Platform `workspace_id` columns are added nullable and the migration explicitly leaves existing records unassigned. Commerce `store_id` is backfilled to the one default store for several tables, but `app_settings.store_id` is added later with no backfill. The actual NULL counts, orphan relationships, and creator evidence are unknown because no database was queried.

Status: **BLOCKED / NOT TESTED**. Required action: take approved backups, run read-only ownership inventory queries, obtain explicit mapping decisions for every NULL row, and only then prepare reviewed backfill SQL.

## Ownership inventory from source

`NULL` below means nullable by migration or intentionally left unassigned; it does not claim the live database currently contains NULL rows.

### Platform database

| Table | Primary key | Ownership field/evidence | Parent relationship | RLS/source status |
|---|---|---|---|---|
| `profiles` | `id` → `auth.users.id` | Global identity; global `role`; not classified as tenant-owned | Auth identity | **REVIEW** — global role and workspace role can diverge. |
| `workspaces` | `id` | `owner_id` nullable, no seeded owner; slug/kind | Root tenant | **FAIL** — built-in rows are inserted without memberships; owner is not enforced. |
| `workspace_members` | `id`; unique `(workspace_id, profile_id)` | `workspace_id`, `profile_id`, membership `role` | Workspace + profile | **REVIEW** — policy uses global role for management. |
| `clients` | `id` | `workspace_id` nullable; `created_by` is creator evidence | None | **FAIL** — row workspace is not bound in `USING`; `created_by` is not used for authorization. |
| `blog_posts` | `id` | `workspace_id` nullable; `author_id` is author evidence | None | **FAIL** — same row-binding issue; published rows also retain a public policy. |
| `support_tickets` | `id` | `workspace_id` nullable; `assigned_to` is not creator evidence | `client_id` optional | **FAIL** — `assigned_to` must not be treated as ownership; row binding absent. |
| `project_templates` | `id` | `workspace_id` nullable; no creator/owner field | None | **BLOCKED** — ownership classification is explicitly ambiguous; public published policy exists. |
| `invoices` | `id` | `workspace_id` nullable; `created_by` is creator evidence | `client_id` optional | **FAIL** — row binding absent; no client/workspace consistency constraint. |
| `app_settings` | `key` | `workspace_id` nullable; key prefix and later backfill are evidence only | Workspace or account notification | **REVIEW** — later policies are row-scoped, but legacy/unscoped service helpers remain. |
| `audit_logs` | `id` | `workspace_id` nullable; `actor_id` is actor evidence | Workspace/profile | **FAIL** — insert checks actor identity but not actor membership in supplied workspace. |
| `notifications` | `id` | `user_id` required; `workspace_id` nullable | Profile/workspace | **REVIEW** — user isolation exists, but workspace consistency is not enforced. |
| `media` | `id` | `workspace_id` nullable; `uploader_id` is uploader evidence | Workspace/profile | **FAIL** — NULL workspace media is visible to all authenticated users and update `WITH CHECK` does not revalidate workspace membership. |

### Commerce database

| Table | Primary key | Ownership field/evidence | Parent relationship | RLS/source status |
|---|---|---|---|---|
| `stores` | `id` | `owner_id` nullable and not FK-backed | Root tenant | **REVIEW** — default store has no seeded owner/member in migration. |
| `store_members` | `id` | `store_id`, `auth_user_id`, membership `role` | Store + auth user | **FAIL** — `auth_user_id` is globally unique, preventing a user from belonging to multiple stores; self-role/update logic needs adversarial tests. |
| `products` | `id` | `store_id` nullable; no creator | None | **FAIL** — active public policy is cross-store; authenticated write role is any store member, not role-specific. |
| `orders` | `id` | `store_id` nullable; customer fields are not ownership proof | `customer_id` has no FK | **FAIL** — customer email policy is cross-store; member policy is broad. |
| `order_items` | `id` | Inherits store only through `order_id`; no own `store_id` | `order_id` required; `product_id` optional | **REVIEW/FAIL** — parent scope exists, but product/order store consistency is not constrained. |
| `store_customers` | `id` | `store_id` nullable; `auth_user_id` globally unique | None | **FAIL** — own-record policy lacks store scope; global email/auth uniqueness conflicts with multi-store isolation. |
| `warehouses` | `id` | `store_id` nullable | None | **FAIL** — `code` unique globally and single-default index is global, not per store. |
| `app_settings` | `key` | `store_id` nullable; later store-scoped policies | Store | **REVIEW** — policy was corrected, but existing NULL state and optional application store ID remain unverified. |
| `inventory_movements` | `id` | `store_id` nullable; `created_by` is actor evidence | `product_id`, `warehouse_id` optional | **FAIL** — no product/warehouse/store consistency constraint. |
| `payments` | `id` | `store_id` nullable | `order_id` optional | **FAIL** — payment store can diverge from order store; service-role-only origin is not a tenant constraint. |

## RLS role coverage summary

| Area | SELECT | INSERT | UPDATE | DELETE | Assessment |
|---|---|---|---|---|---|
| Platform tenant tables | Membership checks exist but are not row-bound | `FOR ALL`/`WITH CHECK` often restricts new workspace ID | Existing-row scope is not consistently row-bound | Existing-row scope is not consistently row-bound | **FAIL** |
| Platform profiles/memberships | Global profile/admin role logic | Admin/global role based | Admin/global role based | Admin/global role based | **FAIL / ambiguous** |
| Commerce tenant tables | Store membership mostly row-bound, with public/customer exceptions | Often any store member | Often any store member | Often any store member | **FAIL** |
| Service-role paths | Bypasses RLS | Bypasses RLS | Bypasses RLS | Bypasses RLS | **FAIL unless server authorization is complete** |
| Parent-child records | Partial parent checks for order items | No composite consistency | No composite consistency | Cascades/SET NULL only | **FAIL** |

Application UI permission checks cannot upgrade any of these results to PASS.

## Safe application-code assessment

No application fix is implemented in this phase. The confirmed blockers require coordinated schema, ownership, and authorization decisions:

- Dashboard and root aggregate pages use service-role clients and only perform session checks.
- `getCaller()` resolves Studio from global profile role instead of verified workspace membership.
- Settings helpers permit optional/unscoped Store settings access, including a service-role write path.
- Existing mutation actions perform useful target scoping in several places, but that cannot compensate for incomplete RLS and missing parent constraints.

A local code change may be prepared after the canonical membership model is approved: require workspace/store membership before every page aggregate, require explicit store IDs for all Store settings operations, and resolve roles from the approved membership records. Implementing those changes before ownership decisions could lock out valid users or preserve the wrong tenant model.

## Approval-required remediation plan

### A. Application code fixes

1. Make workspace/store guards resolve canonical membership and role from the requested tenant.
2. Add authorization to root and dashboard aggregate pages before service-role queries.
3. Remove optional unscoped Store settings reads/writes; require a verified `store_id`.
4. Add explicit parent-store checks to order, payment, inventory, and order-item operations.
5. Add tests for owner/manager/staff/viewer access and cross-tenant IDs.

### B. Database migration proposals — do not execute in this phase

1. Correct all tenant RLS predicates to bind the row tenant ID to the caller's membership tenant ID.
2. Fix the undeclared `v_target_role` migration variable.
3. Derive atomic-function callers from `auth.uid()` and restrict function search path/execute grants.
4. Add approved composite constraints or constraint triggers for order items, payments, inventory movements, products, and warehouses.
5. Replace global uniqueness where multi-store ownership requires scoped uniqueness.
6. Decide and enforce `NOT NULL` ownership after an approved inventory/backfill.

### C. Ownership decisions requiring explicit human confirmation

1. Assign every existing NULL Platform `workspace_id` row or formally classify it as global.
2. Decide whether `project_templates` are global catalog records or Studio-owned records.
3. Confirm whether published blog posts and active products are intentionally public across all stores/workspaces.
4. Define whether a user may belong to multiple stores and workspaces.
5. Confirm creator versus assignee semantics for tickets and actor versus owner semantics for audit/media records.
6. Confirm default store/workspace owner and initial membership provisioning.

### D. Operational evidence required

1. Backup and restore evidence for both Supabase projects.
2. Read-only counts of NULL ownership, orphan parents, mismatched parent/child tenant IDs, duplicate scoped keys, and memberships.
3. Migration dry run in isolated staging databases.
4. RLS matrix tests for anonymous, customer, staff, manager, owner, cross-store, and cross-workspace callers.
5. Post-migration verification and rollback plan.

## Prohibited actions respected

- No production database connection or query was performed.
- No migrations, SQL, RLS changes, ownership backfills, CRUD, or environment changes were performed.
- No AI/Anthropic integration was implemented.

## Phase status

| Gate | Status |
|---|---|
| Source/migration inventory | PASS |
| Live NULL ownership counts | NOT TESTED — database access prohibited |
| Ownership mapping | BLOCKED — human decisions required |
| Platform tenant isolation | FAIL |
| Commerce tenant isolation | FAIL |
| Parent-child consistency | FAIL |
| Role-based authorization | FAIL |
| Safe local application fix ready | NOT VERIFIED |
| Database remediation | BLOCKED — approval, backup, and isolated validation required |

**Final status: BLOCKED — DO NOT APPLY MIGRATIONS OR DEPLOY**
