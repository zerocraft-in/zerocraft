# ZeroCraft Admin — Phase 20.2 Human Ownership Decisions

## Status

**PARTIALLY COMPLETE — HUMAN INPUT REQUIRED**

This document records decisions that must be made by the authorized operator. No answer is selected on the operator's behalf. No database was queried and no ownership was assigned.

## Decision register

| ID | Question | Relevant evidence | Choices and consequences | Required confirmation |
|---|---|---|---|---|
| OD-01 | What should happen to Platform rows with NULL workspace_id? | Platform migration intentionally leaves existing ownership unassigned. No live count exists. | A: map each row using direct evidence; preserves intended tenancy but requires evidence. B: classify specific rows as global; requires global RLS design. C: quarantine for review; preserves safety but delays access. | Approve a row-level mapping rule and evidence standard. |
| OD-02 | What should happen to Commerce rows with NULL store_id? | Several tables were backfilled to the default store in source; app_settings explicitly was not. Live state is unknown. | A: evidence-based store mapping. B: classify as global only if the table is designed global. C: quarantine. Incorrect default assignment creates cross-store exposure. | Approve per-table mapping and quarantine behavior. |
| OD-03 | Is the default Commerce store truly the owner of existing rows? | Source inserts a store with slug store and backfills several tables; no live ownership proof or owner/member seed is available. | A: approve default store for only directly evidenced legacy rows. B: map rows separately. C: quarantine. Choosing A without evidence can transfer records to the wrong tenant. | Confirm whether default-store assignment is allowed and for which tables. |
| OD-04 | Who owns the built-in Studio and Store workspaces? | Workspaces are seeded, but the reviewed migrations do not seed membership rows or a non-null owner. | A: nominate explicit owner(s) and seed memberships. B: keep unowned and block administration. C: use a separate provisioning workflow. | Provide authorized owner identities and provisioning rule; do not infer from email or slug. |
| OD-05 | Are project_templates global catalog records or Studio-owned? | Original table has no owner field; later migration adds nullable workspace_id; published rows have a public policy. | A: global catalog; remove tenant assumptions and design global moderation. B: Studio-owned; require workspace ownership and member RLS. C: per-workspace catalog; requires mapping. | Select exactly one model and public visibility rule. |
| OD-06 | Are published blog posts globally public? | blog_posts has author_id and nullable workspace_id, but a public published policy remains. | A: global public publication. B: public only after approved workspace publication. C: private workspace content. Global publication can leak tenant content if ownership is wrong. | Confirm publication and tenant visibility semantics. |
| OD-07 | Are active products globally public or store-specific? | Products receive store_id later, but the active-product policy is unscoped. | A: global catalog. B: store-specific catalog. C: separate public projection. Each choice changes RLS and URL/catalog behavior. | Confirm public catalog model. |
| OD-08 | Is a user allowed to belong to multiple stores? | store_members.auth_user_id is globally unique, which currently prevents it. | A: one store per user; retain uniqueness. B: many stores per user; replace global uniqueness with scoped uniqueness and require store selection. | Confirm membership cardinality. |
| OD-09 | What is the ownership meaning of Platform creator fields? | clients/invoices have created_by; blog_posts has author_id; support_tickets has assigned_to only. | A: creator is audit evidence only. B: creator is tenant owner only where explicitly approved. C: separate owner_id is required. Treating creator/assignee as tenant owner can misassign records. | Define field semantics per table. |
| OD-10 | How should support ticket ownership work? | assigned_to references a profile but is not creator evidence; ticket workspace_id is nullable. | A: workspace owns ticket, assignee is operational assignment. B: client owns ticket with workspace validation. C: hybrid model. | Confirm ownership and assignment rules. |
| OD-11 | How should audit_logs and media with NULL workspace_id be treated? | audit logs have actor_id; media has uploader_id; both workspace IDs are nullable. | A: account/global records visible only to actor/uploader. B: classify into a tenant. C: quarantine. Broad global visibility risks disclosure. | Approve visibility and mapping rules. |
| OD-12 | How must parent-child Commerce ownership be enforced? | order_items rely on orders; payments have order_id and store_id; inventory_movements have product/warehouse/store IDs. No live mismatch counts exist. | A: composite foreign keys. B: trusted constraint triggers. C: server-only invariant with periodic checks. A/B are stronger; C leaves residual drift risk. | Approve enforcement mechanism and mismatch handling. |

## Required evidence before answers become executable

- Read-only row counts and identifiers for every NULL or mismatched record.
- Direct creator/actor/member evidence where available.
- Current deployed migration history.
- Backup/restore evidence.
- Isolated staging dry run and adversarial RLS tests.

Until these confirmations are recorded, all related remediation remains **BLOCKED — OWNERSHIP DECISION REQUIRED**.
