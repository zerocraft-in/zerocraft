-- Platform DB: Add workspace_id to app_settings (additive)
--
-- Adds workspace_id column and foreign key to app_settings so settings can
-- be scoped to specific workspaces.
--
-- Applied AFTER 20261201000002_platform_rls_policies.sql.
--
-- No backfill, blanket or otherwise: existing rows keep workspace_id = NULL
-- (quarantined) until a workspace assignment is made per row from an
-- approved ownership decision (PH26-D07). Assignment is a separate,
-- evidence-backed step — never a bulk update in a migration.
--
-- Phase 33 correction (P5): this file previously backfilled every
-- `studio.%` / `store.%` settings row to the built-in workspaces. That was
-- an unapproved ownership assignment whose reversal would require a verified
-- backup that does not exist, and it contradicted this header. The backfill
-- statements are removed. NULL-tenant settings rows stay invisible to
-- authenticated callers under the workspace-scoped policies and remain
-- reachable only through the service-role client until assigned.
--
-- The app_settings primary key stays `PRIMARY KEY (key)`: the composite
-- (workspace_id, key) design is an unapproved owner decision
-- (PHASE_32 P38-D16).

-- ------------------------------------------------------------------
-- app_settings: add workspace_id
-- ------------------------------------------------------------------
alter table public.app_settings
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists app_settings_workspace_id_idx
  on public.app_settings(workspace_id);
