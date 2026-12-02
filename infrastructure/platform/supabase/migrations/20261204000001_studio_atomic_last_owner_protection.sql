-- Platform DB: Atomic last-owner protection for studio workspace members (additive)
--
-- Provides SECURITY DEFINER functions that perform last-owner checks and
-- mutations inside a single transaction with advisory locking, preventing
-- TOCTOU races when multiple concurrent requests target the last studio owner.
--
-- Functions verify caller authorization, acquire an advisory lock on the
-- studio workspace, check the last-owner invariant, perform the mutation,
-- and release the lock — all atomically.
--
-- EXECUTE is restricted to authenticated users; the functions themselves
-- enforce that callers are studio workspace owners/admins before allowing
-- any mutation.
--
-- Applied AFTER 20261201000002_platform_rls_policies.sql.

-- ------------------------------------------------------------------
-- Atomic last-owner-protected studio role update
-- ------------------------------------------------------------------

create or replace function public.set_studio_member_role_atomic(
  p_caller_id uuid,
  p_target_profile_id uuid,
  p_workspace_id uuid,
  p_new_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_role text;
  v_target_role text;
  v_owner_count integer;
begin
  -- Verify caller is a member of the studio workspace and has owner/admin role.
  select sm.role into v_caller_role
  from public.workspace_members sm
  where sm.profile_id = p_caller_id
    and sm.workspace_id = p_workspace_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller is not a member of this workspace.';
  end if;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'Caller is not authorized to manage members in this workspace.';
  end if;

  -- Acquire advisory lock on the studio workspace to prevent concurrent last-owner races.
  perform pg_advisory_xact_lock(hashtext('studio_member:' || p_workspace_id::text));

  -- Fetch the target member's current role in this workspace.
  select sm.role into v_target_role
  from public.workspace_members sm
  where sm.profile_id = p_target_profile_id
    and sm.workspace_id = p_workspace_id;

  if v_target_role is null then
    raise exception 'Target member not found in this workspace.';
  end if;

  -- Prevent self-demotion from owner.
  if p_caller_id = p_target_profile_id
     and p_new_role <> 'owner'
     and v_target_role = 'owner' then
    raise exception 'You cannot remove your own owner access.';
  end if;

  -- Count owners in this workspace after accounting for the target's new role.
  select count(*) into v_owner_count
  from public.workspace_members sm
  where sm.workspace_id = p_workspace_id
    and sm.role = 'owner';

  -- If the target is an owner being demoted, and this is the only owner, reject.
  if v_target_role = 'owner'
     and p_new_role <> 'owner'
     and v_owner_count <= 1 then
    raise exception 'This is the only owner. Give someone else owner access first.';
  end if;

  -- Perform the role update atomically (inside the advisory lock transaction).
  update public.workspace_members
  set role = p_new_role,
      updated_at = now()
  where profile_id = p_target_profile_id
    and workspace_id = p_workspace_id;

  if not found then
    raise exception 'Target member not found in this workspace.';
  end if;
end;
$$;

-- Restrict EXECUTE to authenticated users only.
revoke all on function public.set_studio_member_role_atomic(uuid, uuid, uuid, text) from public;
grant execute on function public.set_studio_member_role_atomic(uuid, uuid, uuid, text) to authenticated;

-- ------------------------------------------------------------------
-- Atomic last-owner-protected studio member removal
-- ------------------------------------------------------------------

create or replace function public.remove_studio_member_atomic(
  p_caller_id uuid,
  p_target_profile_id uuid,
  p_workspace_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_role text;
  v_target_role text;
  v_owner_count integer;
begin
  -- Verify caller is a member of the studio workspace and has owner/admin role.
  select sm.role into v_caller_role
  from public.workspace_members sm
  where sm.profile_id = p_caller_id
    and sm.workspace_id = p_workspace_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller is not a member of this workspace.';
  end if;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'Caller is not authorized to manage members in this workspace.';
  end if;

  -- Acquire advisory lock on the studio workspace to prevent concurrent last-owner races.
  perform pg_advisory_xact_lock(hashtext('studio_member:' || p_workspace_id::text));

  -- Verify the target member exists in this workspace.
  if not exists (
    select 1 from public.workspace_members sm
    where sm.profile_id = p_target_profile_id
      and sm.workspace_id = p_workspace_id
  ) then
    raise exception 'Target member not found in this workspace.';
  end if;

  -- Prevent self-removal.
  if p_caller_id = p_target_profile_id then
    raise exception 'You cannot remove your own membership.';
  end if;

  -- Count owners in this workspace.
  select count(*) into v_owner_count
  from public.workspace_members sm
  where sm.workspace_id = p_workspace_id
    and sm.role = 'owner';

  -- Protect the final owner from removal.
  -- Fetch the target's role to check if it's an owner.
  select sm.role into v_target_role
  from public.workspace_members sm
  where sm.profile_id = p_target_profile_id
    and sm.workspace_id = p_workspace_id;

  if v_target_role = 'owner' and v_owner_count <= 1 then
    raise exception 'This is the only owner. Give someone else owner access first.';
  end if;

  -- Remove the workspace membership row atomically.
  delete from public.workspace_members
  where profile_id = p_target_profile_id
    and workspace_id = p_workspace_id;

  if not found then
    raise exception 'Target member not found in this workspace.';
  end if;
end;
$$;

-- Restrict EXECUTE to authenticated users only.
revoke all on function public.remove_studio_member_atomic(uuid, uuid, uuid) from public;
grant execute on function public.remove_studio_member_atomic(uuid, uuid, uuid) to authenticated;
