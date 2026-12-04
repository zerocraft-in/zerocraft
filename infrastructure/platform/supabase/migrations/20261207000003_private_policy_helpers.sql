-- Keep policy-only SECURITY DEFINER helpers out of the exposed public schema.
-- They remain callable by policy evaluation, but are no longer PostgREST RPCs.

begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

create or replace function private.shares_workspace_with(p_target_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members a
    join public.workspace_members b on b.workspace_id = a.workspace_id
    where a.profile_id = auth.uid()
      and a.role in ('owner', 'admin')
      and b.profile_id = p_target_profile_id
  );
$$;

create or replace function private.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.profile_id = auth.uid()
  );
$$;

create or replace function private.can_manage_workspace(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.profile_id = auth.uid()
      and wm.role in ('owner', 'admin')
  );
$$;

grant execute on function private.current_user_role() to authenticated, service_role;
grant execute on function private.shares_workspace_with(uuid) to authenticated, service_role;
grant execute on function private.is_workspace_member(uuid) to authenticated, service_role;
grant execute on function private.can_manage_workspace(uuid) to authenticated, service_role;

alter policy "Users can update own profile" on public.profiles
  using (auth.role() = 'authenticated' and auth.uid() = id)
  with check (
    auth.role() = 'authenticated'
    and auth.uid() = id
    and role = private.current_user_role()
  );

alter policy "Global admins can create workspaces" on public.workspaces
  with check (
    auth.role() = 'authenticated'
    and private.current_user_role() in ('owner', 'admin')
  );

alter policy "Workspace members can view profiles" on public.profiles
  using (
    auth.role() = 'authenticated'
    and (auth.uid() = id or private.shares_workspace_with(profiles.id))
  );

alter policy "Members can view membership in their workspaces" on public.workspace_members
  using (
    auth.role() = 'authenticated'
    and (profile_id = auth.uid() or private.shares_workspace_with(workspace_members.profile_id))
  );

alter policy "Workspace owners and admins can manage membership" on public.workspace_members
  using (auth.role() = 'authenticated' and private.can_manage_workspace(workspace_members.workspace_id))
  with check (auth.role() = 'authenticated' and private.can_manage_workspace(workspace_members.workspace_id));

alter policy "Workspace owners and admins can manage their workspace" on public.workspaces
  using (auth.role() = 'authenticated' and private.can_manage_workspace(workspaces.id))
  with check (auth.role() = 'authenticated' and private.can_manage_workspace(workspaces.id));

alter policy "Workspace owners and admins can delete their workspace" on public.workspaces
  using (auth.role() = 'authenticated' and private.can_manage_workspace(workspaces.id));

alter policy "Workspace members can manage clients" on public.clients
  using (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(clients.workspace_id))
  with check (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(clients.workspace_id));

alter policy "Workspace members can manage blog posts" on public.blog_posts
  using (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(blog_posts.workspace_id))
  with check (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(blog_posts.workspace_id));

alter policy "Workspace members can manage tickets" on public.support_tickets
  using (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(support_tickets.workspace_id))
  with check (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(support_tickets.workspace_id));

alter policy "Workspace members can manage templates" on public.project_templates
  using (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(project_templates.workspace_id))
  with check (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(project_templates.workspace_id));

alter policy "Workspace members can manage invoices" on public.invoices
  using (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(invoices.workspace_id))
  with check (auth.role() = 'authenticated' and workspace_id is not null and private.is_workspace_member(invoices.workspace_id));

drop function public.current_user_role();
drop function public.shares_workspace_with(uuid);
drop function public.is_workspace_member(uuid);
drop function public.can_manage_workspace(uuid);

commit;
