-- Platform DB: Workspace-scoped RLS policies (additive, defense in depth)
--
-- Existing policies use auth.role() = 'authenticated' which lets ANY
-- authenticated user read/write all data. These new policies scope access
-- to the caller's workspace membership via workspace_members.
--
-- Applied AFTER existing migrations. Does not modify existing data.

-- ------------------------------------------------------------------
-- workspaces: scope select to members of the workspace
-- ------------------------------------------------------------------
drop policy if exists "Team can view workspaces" on public.workspaces;

create policy "Members can view their workspaces"
  on public.workspaces for select
  using (
    auth.role() = 'authenticated'
    and (
      id = '00000000-0000-0000-0000-000000000001'::uuid -- studio
      or id = '00000000-0000-0000-0000-000000000002'::uuid -- store
      or exists (
        select 1 from public.workspace_members wm
        where wm.workspace_id = workspaces.id
          and wm.profile_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- profiles: scope select to workspace members
-- ------------------------------------------------------------------
drop policy if exists "Admins can view all profiles" on public.profiles;

create policy "Workspace members can view profiles"
  on public.profiles for select
  using (
    auth.uid() = id
    or exists (
      select 1 from public.workspace_members wm
      where wm.profile_id = auth.uid()
        and public.current_user_role() in ('owner', 'admin')
    )
  );

-- ------------------------------------------------------------------
-- blog_posts: scope to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage posts" on public.blog_posts;

create policy "Studio members can manage blog posts"
  on public.blog_posts for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
        and wm.role in ('owner', 'admin', 'editor')
    )
  );

-- ------------------------------------------------------------------
-- clients: scope to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage clients" on public.clients;

create policy "Studio members can manage clients"
  on public.clients for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  );

-- ------------------------------------------------------------------
-- invoices: scope to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage invoices" on public.invoices;

create policy "Studio members can manage invoices"
  on public.invoices for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  );

-- ------------------------------------------------------------------
-- support_tickets: scope to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage tickets" on public.support_tickets;

create policy "Studio members can manage tickets"
  on public.support_tickets for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  );

-- ------------------------------------------------------------------
-- project_templates: scope to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage templates" on public.project_templates;

create policy "Studio members can manage templates"
  on public.project_templates for all
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  );

-- ------------------------------------------------------------------
-- app_settings: scope to workspace members (keep account.notifications per-user)
-- ------------------------------------------------------------------
-- The existing policies in 20261128000010_settings_policies.sql and
-- 20261128000012_profile_role_helper.sql already handle this correctly.
-- No changes needed here beyond what exists.

-- ------------------------------------------------------------------
-- audit_logs: scope select to workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can view audit logs" on public.audit_logs;

create policy "Workspace members can view audit logs"
  on public.audit_logs for select
  using (
    auth.role() = 'authenticated'
    and (
      workspace_id is null
      or exists (
        select 1 from public.workspace_members wm
        where wm.workspace_id = audit_logs.workspace_id
          and wm.profile_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- media: scope select to workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can view media" on public.media;

create policy "Workspace members can view media"
  on public.media for select
  using (
    auth.role() = 'authenticated'
    and (
      workspace_id is null
      or exists (
        select 1 from public.workspace_members wm
        where wm.workspace_id = media.workspace_id
          and wm.profile_id = auth.uid()
      )
    )
  );

-- ------------------------------------------------------------------
-- workspace_members: already scoped correctly in migration 2
-- ------------------------------------------------------------------
-- No changes needed.
