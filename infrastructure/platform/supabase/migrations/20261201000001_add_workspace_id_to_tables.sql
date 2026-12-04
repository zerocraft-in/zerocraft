-- Platform DB: Add workspace_id to workspace-owned tables (additive)
--
-- Adds workspace_id column and foreign key to tables that currently lack
-- workspace ownership. Existing rows are left NULL (unassigned) until
-- explicitly assigned via an approved ownership decision. Workspace ownership
-- is immutable after creation.
--
-- Applied AFTER 20261130000001_workspace_scoped_rls.sql. Does not modify
-- existing data values, only adds columns and constraints.
-- No blanket backfill: every row requires an explicit business-owner decision
-- (PH26-D01 through D05) before workspace_id is assigned.

-- ------------------------------------------------------------------
-- clients: add workspace_id
-- ------------------------------------------------------------------
alter table public.clients
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists clients_workspace_id_idx
  on public.clients(workspace_id);

-- ------------------------------------------------------------------ blog_posts: add workspace_id
-- ------------------------------------------------------------------
alter table public.blog_posts
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists blog_posts_workspace_id_idx
  on public.blog_posts(workspace_id);

-- ------------------------------------------------------------------ support_tickets: add workspace_id
-- ------------------------------------------------------------------
alter table public.support_tickets
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists support_tickets_workspace_id_idx
  on public.support_tickets(workspace_id);

-- ------------------------------------------------------------------ project_templates: add workspace_id
-- ------------------------------------------------------------------
alter table public.project_templates
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists project_templates_workspace_id_idx
  on public.project_templates(workspace_id);

-- ------------------------------------------------------------------ invoices: add workspace_id
-- ------------------------------------------------------------------
alter table public.invoices
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists invoices_workspace_id_idx
  on public.invoices(workspace_id);

-- ------------------------------------------------------------------ app_settings: add workspace_id
-- ------------------------------------------------------------------
-- The app_settings workspace-scoped policies in the next migration reference
-- this column, so it must exist before those policies are created. The later
-- 20261202000001 migration keeps its own idempotent add/index for environments
-- that have already applied that migration.
alter table public.app_settings
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists app_settings_workspace_id_idx
  on public.app_settings(workspace_id);
