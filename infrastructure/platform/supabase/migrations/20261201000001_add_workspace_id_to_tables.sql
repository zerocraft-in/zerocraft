-- Platform DB: Add workspace_id to workspace-owned tables (additive)
--
-- Adds workspace_id column and foreign key to tables that currently lack
-- workspace ownership. Existing rows are backfilled to NULL (orphaned)
-- until explicitly assigned. Workspace ownership is immutable after creation.
--
-- Applied AFTER 20261130000001_workspace_scoped_rls.sql. Does not modify
-- existing data values, only adds columns and constraints.

-- ------------------------------------------------------------------
-- clients: add workspace_id
-- ------------------------------------------------------------------
alter table public.clients
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists clients_workspace_id_idx
  on public.clients(workspace_id);

-- ------------------------------------------------------------------
-- blog_posts: add workspace_id
-- ------------------------------------------------------------------
alter table public.blog_posts
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists blog_posts_workspace_id_idx
  on public.blog_posts(workspace_id);

-- ------------------------------------------------------------------
-- support_tickets: add workspace_id
-- ------------------------------------------------------------------
alter table public.support_tickets
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists support_tickets_workspace_id_idx
  on public.support_tickets(workspace_id);

-- ------------------------------------------------------------------
-- project_templates: add workspace_id
-- ------------------------------------------------------------------
alter table public.project_templates
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists project_templates_workspace_id_idx
  on public.project_templates(workspace_id);

-- ------------------------------------------------------------------
-- invoices: add workspace_id
-- ------------------------------------------------------------------
alter table public.invoices
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists invoices_workspace_id_idx
  on public.invoices(workspace_id);
