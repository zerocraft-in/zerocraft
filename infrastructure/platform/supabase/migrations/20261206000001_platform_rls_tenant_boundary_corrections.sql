-- Platform DB: Tenant-boundary RLS corrections (forward-only)
--
-- Corrects the Phase 32 findings P1, P2, P3, P4 and P8 without changing any
-- table schema and without assigning, backfilling or classifying any
-- ownership data:
--
--   P1  "Workspace members can view profiles" leaked every profile to any
--       global owner/admin: the `exists` subquery was not correlated with the
--       profile row being read. Replaced with a shared-workspace check.
--
--   P2  The five studio content tables (clients, blog_posts, support_tickets,
--       project_templates, invoices) pinned writes to the single
--       `slug='studio'` workspace via a `limit 1` subquery. Replaced with a
--       row-correlated check: the caller must be a member of the workspace
--       that owns the row, for both USING and WITH CHECK.
--
--   P3  "Admins can manage workspaces" and "Admins can manage membership"
--       used the GLOBAL profile role (`current_user_role()`), letting a global
--       admin manage any workspace and any membership directly. Replaced with
--       workspace-scoped owner/admin checks.
--
--   P4  Direct INSERT/UPDATE/DELETE on workspace_members bypassed the atomic
--       last-owner RPCs. Revoked from anon/authenticated and backed by a
--       last-owner trigger as defence in depth.
--
--   P8  (found in Phase 33) The pending policies on profiles and
--       workspace_members queried each other's tables directly, which raises
--       PostgreSQL 42P17 "infinite recursion detected in policy" at runtime.
--       All membership lookups now go through SECURITY DEFINER helpers, the
--       documented fix for policy recursion.
--
-- Ownership rules are preserved: no workspace_id value is written or changed
-- by this migration, NULL/unclassified rows stay quarantined (invisible to
-- authenticated callers, reachable only via service_role), and no RLS is
-- weakened for them.
--
-- Applied AFTER 20261205000001_platform_rpc_security_hardening.sql.

-- ------------------------------------------------------------------
-- SECURITY DEFINER helpers (the PostgreSQL-documented fix for
-- 42P17 policy recursion: the inner read runs as the table owner
-- and is not re-subject to RLS)
-- ------------------------------------------------------------------

-- True when the caller and the target profile share a workspace and the
-- caller is an owner/admin of it.
create or replace function public.shares_workspace_with(p_target_profile_id uuid)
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

-- True when the caller holds any membership role in the workspace.
create or replace function public.is_workspace_member(p_workspace_id uuid)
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

-- True when the caller is an owner/admin member of the workspace.
create or replace function public.can_manage_workspace(p_workspace_id uuid)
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

revoke all on function public.shares_workspace_with(uuid) from public, anon;
revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.can_manage_workspace(uuid) from public, anon;

grant execute on function public.shares_workspace_with(uuid) to authenticated;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.can_manage_workspace(uuid) to authenticated;

grant execute on function public.shares_workspace_with(uuid) to service_role;
grant execute on function public.is_workspace_member(uuid) to service_role;
grant execute on function public.can_manage_workspace(uuid) to service_role;

-- ------------------------------------------------------------------
-- P1 + P8: profiles — correlated, recursion-free visibility
-- ------------------------------------------------------------------
-- A caller sees their own profile, or (as an owner/admin) the profiles of
-- people who share a workspace with them. The old global-admin branch that
-- exposed every profile is removed. The legacy live-only policy is dropped
-- idempotently for environments that still carry it.
drop policy if exists "Admins can view all profiles" on public.profiles;

drop policy if exists "Workspace members can view profiles" on public.profiles;
create policy "Workspace members can view profiles"
  on public.profiles for select
  using (
    auth.role() = 'authenticated'
    and (
      auth.uid() = id
      or public.shares_workspace_with(profiles.id)
    )
  );

-- ------------------------------------------------------------------
-- P2 + P8: studio content tables — row-correlated workspace boundary
-- ------------------------------------------------------------------
-- USING and WITH CHECK enforce the same boundary: the caller must be a
-- member of the workspace that owns the row. No `limit 1`, no hardcoded
-- workspace slug, no arbitrary tenant selection.

drop policy if exists "Studio members can manage clients" on public.clients;
create policy "Workspace members can manage clients"
  on public.clients for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(clients.workspace_id)
  )
  with check (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(clients.workspace_id)
  );

drop policy if exists "Studio members can manage blog posts" on public.blog_posts;
create policy "Workspace members can manage blog posts"
  on public.blog_posts for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(blog_posts.workspace_id)
  )
  with check (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(blog_posts.workspace_id)
  );

drop policy if exists "Studio members can manage tickets" on public.support_tickets;
create policy "Workspace members can manage tickets"
  on public.support_tickets for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(support_tickets.workspace_id)
  )
  with check (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(support_tickets.workspace_id)
  );

drop policy if exists "Studio members can manage templates" on public.project_templates;
create policy "Workspace members can manage templates"
  on public.project_templates for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(project_templates.workspace_id)
  )
  with check (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(project_templates.workspace_id)
  );

drop policy if exists "Studio members can manage invoices" on public.invoices;
create policy "Workspace members can manage invoices"
  on public.invoices for all
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(invoices.workspace_id)
  )
  with check (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and public.is_workspace_member(invoices.workspace_id)
  );

-- ------------------------------------------------------------------
-- P3: workspaces — scoped management instead of global-role management
-- ------------------------------------------------------------------
drop policy if exists "Admins can manage workspaces" on public.workspaces;

create policy "Global admins can create workspaces"
  on public.workspaces for insert
  with check (public.current_user_role() in ('owner', 'admin'));

create policy "Workspace owners and admins can manage their workspace"
  on public.workspaces for update
  using (public.can_manage_workspace(workspaces.id))
  with check (public.can_manage_workspace(workspaces.id));

create policy "Workspace owners and admins can delete their workspace"
  on public.workspaces for delete
  using (public.can_manage_workspace(workspaces.id));

-- ------------------------------------------------------------------
-- P3 + P8: workspace_members — scoped management, recursion-free reads
-- ------------------------------------------------------------------
drop policy if exists "Admins can manage membership" on public.workspace_members;
create policy "Workspace owners and admins can manage membership"
  on public.workspace_members for all
  using (public.can_manage_workspace(workspace_members.workspace_id))
  with check (public.can_manage_workspace(workspace_members.workspace_id));

drop policy if exists "Members can view membership in their workspaces" on public.workspace_members;
create policy "Members can view membership in their workspaces"
  on public.workspace_members for select
  using (
    auth.role() = 'authenticated'
    and (
      profile_id = auth.uid()
      or public.shares_workspace_with(workspace_members.profile_id)
    )
  );

-- ------------------------------------------------------------------
-- P4: member-table direct DML must not bypass the atomic RPCs
-- ------------------------------------------------------------------
-- Reads stay available to members; writes go through the SECURITY DEFINER
-- RPCs invoked by the trusted server (service_role is unaffected by these
-- revokes because it bypasses RLS and keeps its grants).
revoke insert, update, delete on public.workspace_members from anon, authenticated;

-- ------------------------------------------------------------------
-- P4: last-owner trigger (defence in depth behind the RPCs)
-- ------------------------------------------------------------------
-- Blocks any remaining write path (e.g. a future service-role code path)
-- from demoting or removing the final owner of a workspace while that
-- owner's auth user still exists. Cascaded deletes triggered by auth user
-- deletion are allowed through: the user is gone, so blocking the row
-- delete would only leave a dangling owner row.
create or replace function public.enforce_workspace_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_count integer;
  v_user_exists boolean;
begin
  if TG_OP = 'UPDATE' and OLD.role = 'owner' and NEW.role <> 'owner' then
    select exists (
      select 1 from auth.users u where u.id = OLD.profile_id
    ) into v_user_exists;

    if v_user_exists then
      perform pg_advisory_xact_lock(hashtext('workspace_members:' || OLD.workspace_id::text));
      select count(*) into v_owner_count
      from public.workspace_members sm
      where sm.workspace_id = OLD.workspace_id
        and sm.role = 'owner'
        and sm.profile_id <> OLD.profile_id;
      if v_owner_count < 1 then
        raise exception 'This is the only owner. Give someone else owner access first.'
          using errcode = '42501';
      end if;
    end if;
  elsif TG_OP = 'DELETE' and OLD.role = 'owner' then
    select exists (
      select 1 from auth.users u where u.id = OLD.profile_id
    ) into v_user_exists;

    if v_user_exists then
      perform pg_advisory_xact_lock(hashtext('workspace_members:' || OLD.workspace_id::text));
      select count(*) into v_owner_count
      from public.workspace_members sm
      where sm.workspace_id = OLD.workspace_id
        and sm.role = 'owner'
        and sm.profile_id <> OLD.profile_id;
      if v_owner_count < 1 then
        raise exception 'This is the only owner. Give someone else owner access first.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return coalesce(NEW, OLD);
end;
$$;

drop trigger if exists enforce_workspace_last_owner on public.workspace_members;
create trigger enforce_workspace_last_owner
  before update of role or delete on public.workspace_members
  for each row execute function public.enforce_workspace_last_owner();
