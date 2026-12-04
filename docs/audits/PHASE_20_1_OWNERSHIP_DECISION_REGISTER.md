# Phase 20.1 — Ownership Decision Register

## Status

**BLOCKED — OWNERSHIP DECISION REQUIRED**

No ownership was inferred or backfilled.

| Decision | Current evidence | Safe classification | Human decision required |
|---|---|---|---|
| Platform NULL workspace_id rows | Migration explicitly leaves existing rows unassigned; live counts were not queried | BLOCKED — DATABASE EVIDENCE REQUIRED | Inventory each row and assign only with direct evidence or classify as global. |
| Commerce NULL store_id rows | Several tables are backfilled to one default store by migration; app_settings is explicitly not backfilled; live state was not queried | BLOCKED — DATABASE EVIDENCE REQUIRED | Verify every row and approve any default-store assignment. |
| Default store ownership | stores.owner_id is nullable and default store has no seeded owner/member in source | BLOCKED — OWNERSHIP DECISION REQUIRED | Name the owner and provisioning rule through an authorized process; do not infer from email or slug. |
| Built-in Studio/Store workspace membership | workspaces are seeded but membership rows are not seeded in the reviewed migration | BLOCKED — OWNERSHIP DECISION REQUIRED | Define initial owners and workspace memberships. |
| project_templates | Has workspace_id added later but no creator/owner evidence in original schema; public published policy exists | BLOCKED — OWNERSHIP DECISION REQUIRED | Choose global catalog or Studio-owned model. |
| Published blog_posts | Has author_id and workspace_id, plus public published policy | BLOCKED — OWNERSHIP DECISION REQUIRED | Confirm whether publication is globally public or tenant-scoped. |
| Active products | Has store_id but public active-product policy is unscoped | BLOCKED — OWNERSHIP DECISION REQUIRED | Confirm global catalog versus per-store catalog. |
| Support ticket assignment | assigned_to references a profile but is not creator evidence | PROPOSED — HUMAN APPROVAL REQUIRED | Define creator, assignee, and workspace ownership separately. |
| Audit log ownership | actor_id and optional workspace_id | PROPOSED — HUMAN APPROVAL REQUIRED | Require actor membership for workspace events; actor-only for account events. |
| Media ownership | uploader_id and nullable workspace_id | BLOCKED — DATABASE EVIDENCE REQUIRED | Classify existing NULL media and decide whether any media is intentionally global. |
| Multi-store membership | store_members.auth_user_id is globally unique | BLOCKED — OWNERSHIP DECISION REQUIRED | Decide whether one user may belong to multiple stores; schema uniqueness depends on this. |
| Parent-child mismatches | No live inventory was performed | BLOCKED — DATABASE EVIDENCE REQUIRED | Inventory order items, payments, products, warehouses, and movements before constraints. |

## Prohibited assumptions

- assigned_to is not creator.
- created_by is not automatically tenant ownership.
- default store is not proof of ownership.
- project_templates are not automatically Studio-owned.
- NULL ownership cannot be backfilled automatically.

## Required evidence package

Approved read-only inventory queries, backup/restore evidence, human mappings, isolated migration dry run, and rollback plan are required before any production ownership change.
