# Phase 20.1 — Platform RLS Migration Proposal

## Status

**PROPOSED — HUMAN APPROVAL REQUIRED**

This document is a proposal only. No SQL was executed and no migration file was applied.

## Common policy shape

For a tenant-owned row with workspace_id, every policy must bind the row to a membership row for the same workspace:

    exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = <row>.workspace_id
        and wm.profile_id = (select auth.uid())
    )

Use TO authenticated; include both USING and WITH CHECK for UPDATE. Writes must validate the same workspace ID and role. Service role is not a substitute for these policies.

## Table proposals

| Table | SELECT | INSERT | UPDATE | DELETE | Ownership decision |
|---|---|---|---|---|---|
| clients | Same-row Studio membership | Studio membership; workspace_id equals approved Studio ID | Same-row membership; immutable tenant ID | Same-row membership plus approved write role | created_by is evidence only, not tenant ownership. |
| blog_posts | Studio membership, plus separately approved public published policy | Studio write role and Studio ID | Studio write role; preserve tenant ID | Studio write role | Decide whether published posts are global or workspace-scoped. |
| support_tickets | Same-row Studio membership | Studio membership; client relationship must be same workspace if client set | Same-row membership; assignment may change only by permission | Studio write role | assigned_to is not creator/owner. |
| project_templates | Pending global-vs-Studio decision | Pending decision | Pending decision | Pending decision | BLOCKED — OWNERSHIP DECISION REQUIRED. |
| invoices | Same-row Studio membership | Studio membership; client relationship must be same workspace if client set | Same-row membership; tenant immutable | Studio write role | created_by is creator evidence only. |
| app_settings | Workspace ID and key prefix must agree | Workspace admin or user-owned notification rule | Same with WITH CHECK | Workspace admin | Keep account notifications user-scoped and workspace ID NULL. |
| audit_logs | Same-row membership; NULL workspace only actor | actor_id = auth.uid() and actor is member of supplied workspace, or trusted server path | Deny | Deny | Never accept arbitrary workspace actor pairing. |
| media | Same-row membership; no global NULL visibility unless explicitly public | Uploader and workspace membership | Uploader plus workspace membership in WITH CHECK | Uploader plus workspace membership | Decide treatment of existing NULL rows before NOT NULL. |
| notifications | user_id = auth.uid() and, if set, membership in workspace_id | Same user and workspace consistency | Same user and workspace consistency | Same user or server-only policy | User-scoped records are not automatically tenant-owned. |
| workspaces | Membership only | Explicit approved provisioning path | Owner/admin of that workspace | Explicit lifecycle policy | Built-in workspace owners/members must be seeded by approved decision. |
| workspace_members | Caller membership in same workspace; owner/admin may view all members | Owner/admin of target workspace | Owner/admin; protect role changes | Owner/admin; final owner atomic function | Do not use global profile role as tenant membership. |
| profiles | Own profile or approved workspace relationship | Auth trigger/server only | Own non-role fields; system-admin role changes | Auth lifecycle only | Global identity table; do not classify as tenant-owned. |

## Validation required before application

- Isolated database migration dry run.
- RLS tests for anonymous, staff, manager, owner, non-member, and cross-workspace callers.
- NULL ownership inventory and explicit mapping.
- Foreign-key and parent consistency checks.
- Backup/restore evidence and rollback plan.

Classification: **PROPOSED — HUMAN APPROVAL REQUIRED**.
