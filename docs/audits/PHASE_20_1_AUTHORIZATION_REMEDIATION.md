# Phase 20.1 — Authorization Remediation

## Status

**BLOCKED — OWNERSHIP DECISION REQUIRED**

## Current model

- Authentication is validated with Supabase auth.getUser().
- Studio role is currently derived from global profiles.role.
- Store role is read from store_members.
- workspace_members exists with workspace-specific roles, but the caller resolver does not use it for Studio authorization.
- hasWorkspaceAccess() returns true for any normalized role and assumes membership was already proven.
- UI permission components are not a security boundary.

## Target model

Authorization must resolve:

1. auth.uid() and verified session identity.
2. The requested workspace/store ID, resolved server-side.
3. A membership row for that exact tenant.
4. The membership role for that exact tenant.
5. The requested permission against that role.
6. The target record's tenant ID before any service-role operation.

Canonical mapping requires approval: owner -> owner, admin/editor -> manager, viewer -> staff. No role or membership may be inferred from email, assigned_to, created_by, default store names, or UI state.

## Boundary requirements

| Boundary | Owner | Manager | Staff | Missing membership |
|---|---:|---:|---:|---:|
| Read tenant data | allow | allow | allow if approved | deny |
| Write ordinary tenant records | allow | allow | only explicitly approved permissions | deny |
| Manage members/roles | allow | only if approved | deny | deny |
| Transfer/remove final owner | protected atomic function only | protected atomic function only if approved | deny | deny |
| Change global identity/profile role | separate system-admin boundary | deny | deny | deny |

## Application changes

1. Replace Studio global-profile authorization with exact workspace_members lookup after membership seed semantics are approved.
2. Make requireWorkspaceAccess() verify the requested tenant, not just a non-null role.
3. Add pre-query guards to WorkspacesPage, Studio dashboard, Store dashboard, and data pages that use service role.
4. Require explicit storeId for all Store settings reads/writes.
5. Scope target lookups and mutations by both record ID and verified tenant ID.
6. Treat assigned_to as assignment only; never creator or ownership.
7. Keep profiles global unless a separate approved design says otherwise.

Classification: **PROPOSED — HUMAN APPROVAL REQUIRED**. No authorization code was changed because missing membership provisioning and canonical ownership decisions can otherwise lock out or misclassify users.
