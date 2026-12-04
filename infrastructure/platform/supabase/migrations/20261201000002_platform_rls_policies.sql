-- Platform DB: Workspace-scoped RLS policies (replaces 20261130000001)
--
-- Replaces the previous workspace-scoped RLS migration which used hardcoded
-- UUIDs that will not match gen_random_uuid() workspace IDs. Uses workspace
-- slug lookup instead.
--
-- Applied AFTER 20261201000001_add_workspace_id_to_tables.sql.
-- Does NOT modify existing data values; only replaces RLS policies.

-- ------------------------------------------------------------------
-- workspaces: scope select to members (use slug, not hardcoded UUID)
-- ------------------------------------------------------------------
drop policy if exists "Team can view workspaces" on public.workspaces;
drop policy if exists "Members can view their workspaces" on public.workspaces;

create policy "Members can view their workspaces"
  on public.workspaces for select
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = workspaces.id
        and wm.profile_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------
-- profiles: scope select to workspace members
-- ------------------------------------------------------------------
drop policy if exists "Workspace members can view profiles" on public.profiles;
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
-- clients: scope all operations to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage clients" on public.clients;
drop policy if exists "Studio members can manage clients" on public.clients;

create policy "Studio members can manage clients"
  on public.clients for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  )
  with check (
    workspace_id = (
      select w.id from public.workspaces w
      where w.slug = 'studio'
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- blog_posts: scope all operations to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage posts" on public.blog_posts;
drop policy if exists "Studio members can manage blog posts" on public.blog_posts;

-- Public can still read published posts
create policy "Studio members can manage blog posts"
  on public.blog_posts for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  )
  with check (
    workspace_id = (
      select w.id from public.workspaces w
      where w.slug = 'studio'
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- support_tickets: scope all operations to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage tickets" on public.support_tickets;
drop policy if exists "Studio members can manage tickets" on public.support_tickets;

create policy "Studio members can manage tickets"
  on public.support_tickets for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  )
  with check (
    workspace_id = (
      select w.id from public.workspaces w
      where w.slug = 'studio'
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- project_templates: scope all operations to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage templates" on public.project_templates;
drop policy if exists "Studio members can manage templates" on public.project_templates;

create policy "Studio members can manage templates"
  on public.project_templates for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  )
  with check (
    workspace_id = (
      select w.id from public.workspaces w
      where w.slug = 'studio'
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- invoices: scope all operations to studio workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can manage invoices" on public.invoices;
drop policy if exists "Studio members can manage invoices" on public.invoices;

create policy "Studio members can manage invoices"
  on public.invoices for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = 'studio'
    )
  )
  with check (
    workspace_id = (
      select w.id from public.workspaces w
      where w.slug = 'studio'
      limit 1
    )
  );

-- ------------------------------------------------------------------
-- app_settings: restrict reads to workspace members
-- ------------------------------------------------------------------
drop policy if exists "Team can read workspace app settings" on public.app_settings;
drop policy if exists "Admins can manage workspace app settings" on public.app_settings;
drop policy if exists "Workspace members can read workspace app settings" on public.app_settings;
drop policy if exists "Workspace admins can manage workspace app settings" on public.app_settings;

create policy "Workspace members can read workspace app settings"
  on public.app_settings for select
  using (
    auth.role() = 'authenticated'
    and (
      key like 'account.notifications.%'
      and key = 'account.notifications.' || auth.uid()::text
    )
    or (
      key not like 'account.notifications.%'
      and exists (
        select 1 from public.workspace_members wm
        join public.workspaces w on w.id = wm.workspace_id
        where wm.profile_id = auth.uid()
      )
    )
  );

create policy "Workspace admins can manage workspace app settings"
  on public.app_settings for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = key::text
        and wm.role in ('owner', 'admin')
    )
  )
  with check (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.profile_id = auth.uid()
        and w.slug = key::text
        and wm.role in ('owner', 'admin')
    )
  );

drop policy if exists "Users add their own notification preferences" on public.app_settings;
drop policy if exists "Users update their own notification preferences" on public.app_settings;

create policy "Users add their own notification preferences"
  on public.app_settings for insert
  with check (
    auth.role() = 'authenticated'
    and key = 'account.notifications.' || auth.uid()::text
    and workspace_id is null
  );

create policy "Users update their own notification preferences"
  on public.app_settings for update
  using (
    auth.role() = 'authenticated'
    and key = 'account.notifications.' || auth.uid()::text
    and workspace_id is null
  )
  with check (
    auth.role() = 'authenticated'
    and key = 'account.notifications.' || auth.uid()::text
    and workspace_id is null
  );

-- ------------------------------------------------------------------
-- audit_logs: enforce actor_id = auth.uid() for inserts
-- ------------------------------------------------------------------
drop policy if exists "Team can view audit logs" on public.audit_logs;
drop policy if exists "Workspace members can view audit logs" on public.audit_logs;
drop policy if exists "System can insert audit logs" on public.audit_logs;
drop policy if exists "Authenticated users can insert their own audit logs" on public.audit_logs;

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

create policy "Authenticated users can insert their own audit logs"
  on public.audit_logs for insert
  with check (
    actor_id = auth.uid()
  );

-- ------------------------------------------------------------------
-- media: validate workspace_id on INSERT, add UPDATE/DELETE
-- ------------------------------------------------------------------
drop policy if exists "Team can view media" on public.media;
drop policy if exists "Workspace members can view media" on public.media;
drop policy if exists "Users can add their own media" on public.media;
drop policy if exists "Workspace members can add media" on public.media;
drop policy if exists "Workspace members can update their own media" on public.media;
drop policy if exists "Workspace members can delete their own media" on public.media;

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

create policy "Workspace members can add media"
  on public.media for insert
  with check (
    auth.uid() = uploader_id
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = media.workspace_id
        and wm.profile_id = auth.uid()
    )
  );

create policy "Workspace members can update their own media"
  on public.media for update
  using (
    auth.uid() = uploader_id
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = media.workspace_id
        and wm.profile_id = auth.uid()
    )
  )
  with check (
    auth.uid() = uploader_id
  );

create policy "Workspace members can delete their own media"
  on public.media for delete
  using (
    auth.uid() = uploader_id
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = media.workspace_id
        and wm.profile_id = auth.uid()
    )
  );