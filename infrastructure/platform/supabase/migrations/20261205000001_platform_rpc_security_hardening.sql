-- Platform DB: Harden atomic studio member RPCs (forward-only)
--
-- Replaces the functions created by
-- 20261204000001_studio_atomic_last_owner_protection.sql.
--
-- The historical functions authorized on a caller-supplied p_caller_id and were
-- executable by authenticated users, so any signed-in user could forge the
-- caller identity through PostgREST. This migration:
--   * binds p_caller_id to auth.uid() whenever a JWT is present;
--   * permits the non-JWT path only for service_role, which is the trusted
--     server-side invocation path used by apps/admin;
--   * revokes EXECUTE from PUBLIC, anon and authenticated;
--   * grants EXECUTE only to service_role;
--   * keeps SECURITY DEFINER with an empty search_path;
--   * preserves the advisory lock and last-owner protection.
--
-- Applied AFTER 20261204000002_platform_app_settings_rls_correction.sql.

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
  v_uid         uuid := auth.uid();
  v_actor_id    uuid;
  v_caller_role text;
  v_target_role text;
  v_owner_count integer;
begin
  -- Bind the acting identity. A JWT caller must match p_caller_id. The only
  -- non-JWT path is service_role, which is the trusted server context.
  if v_uid is not null then
    if p_caller_id is distinct from v_uid then
      raise exception 'Caller identity mismatch.' using errcode = '42501';
    end if;
    v_actor_id := v_uid;
  elsif auth.role() = 'service_role' then
    v_actor_id := p_caller_id;
  else
    raise exception 'Not authorized.' using errcode = '42501';
  end if;

  if p_new_role not in ('owner', 'admin', 'editor', 'viewer') then
    raise exception 'Invalid role.' using errcode = '22023';
  end if;

  -- Verify the actor is a member of the studio workspace and has owner/admin role.
  select sm.role into v_caller_role
  from public.workspace_members sm
  where sm.profile_id = v_actor_id
    and sm.workspace_id = p_workspace_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller is not a member of this workspace.' using errcode = '42501';
  end if;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'Caller is not authorized to manage members in this workspace.' using errcode = '42501';
  end if;

  -- Acquire advisory lock on the studio workspace to prevent concurrent last-owner races.
  perform pg_advisory_xact_lock(hashtext('studio_member:' || p_workspace_id::text));

  -- Fetch the target member's current role in this workspace.
  select sm.role into v_target_role
  from public.workspace_members sm
  where sm.profile_id = p_target_profile_id
    and sm.workspace_id = p_workspace_id;

  if v_target_role is null then
    raise exception 'Target member not found in this workspace.' using errcode = 'P0002';
  end if;

  -- Prevent self-demotion from owner.
  if v_actor_id = p_target_profile_id
     and p_new_role <> 'owner'
     and v_target_role = 'owner' then
    raise exception 'You cannot remove your own owner access.' using errcode = '42501';
  end if;

  -- Count owners in this workspace.
  select count(*) into v_owner_count
  from public.workspace_members sm
  where sm.workspace_id = p_workspace_id
    and sm.role = 'owner';

  -- If the target is an owner being demoted, and this is the only owner, reject.
  if v_target_role = 'owner'
     and p_new_role <> 'owner'
     and v_owner_count <= 1 then
    raise exception 'This is the only owner. Give someone else owner access first.' using errcode = '42501';
  end if;

  -- Perform the role update atomically (inside the advisory lock transaction).
  update public.workspace_members
  set role = p_new_role,
      updated_at = now()
  where profile_id = p_target_profile_id
    and workspace_id = p_workspace_id;

  if not found then
    raise exception 'Target member not found in this workspace.' using errcode = 'P0002';
  end if;
end;
$$;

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
  v_uid         uuid := auth.uid();
  v_actor_id    uuid;
  v_caller_role text;
  v_target_role text;
  v_owner_count integer;
begin
  -- Bind the acting identity. A JWT caller must match p_caller_id. The only
  -- non-JWT path is service_role, which is the trusted server context.
  if v_uid is not null then
    if p_caller_id is distinct from v_uid then
      raise exception 'Caller identity mismatch.' using errcode = '42501';
    end if;
    v_actor_id := v_uid;
  elsif auth.role() = 'service_role' then
    v_actor_id := p_caller_id;
  else
    raise exception 'Not authorized.' using errcode = '42501';
  end if;

  -- Verify the actor is a member of the studio workspace and has owner/admin role.
  select sm.role into v_caller_role
  from public.workspace_members sm
  where sm.profile_id = v_actor_id
    and sm.workspace_id = p_workspace_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller is not a member of this workspace.' using errcode = '42501';
  end if;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'Caller is not authorized to manage members in this workspace.' using errcode = '42501';
  end if;

  -- Acquire advisory lock on the studio workspace to prevent concurrent last-owner races.
  perform pg_advisory_xact_lock(hashtext('studio_member:' || p_workspace_id::text));

  -- Fetch the target member's current role in this workspace.
  select sm.role into v_target_role
  from public.workspace_members sm
  where sm.profile_id = p_target_profile_id
    and sm.workspace_id = p_workspace_id;

  if v_target_role is null then
    raise exception 'Target member not found in this workspace.' using errcode = 'P0002';
  end if;

  -- Prevent self-removal.
  if v_actor_id = p_target_profile_id then
    raise exception 'You cannot remove your own membership.' using errcode = '42501';
  end if;

  -- Count owners in this workspace.
  select count(*) into v_owner_count
  from public.workspace_members sm
  where sm.workspace_id = p_workspace_id
    and sm.role = 'owner';

  -- Protect the final owner from removal.
  if v_target_role = 'owner' and v_owner_count <= 1 then
    raise exception 'This is the only owner. Give someone else owner access first.' using errcode = '42501';
  end if;

  -- Remove the workspace membership row atomically.
  delete from public.workspace_members
  where profile_id = p_target_profile_id
    and workspace_id = p_workspace_id;

  if not found then
    raise exception 'Target member not found in this workspace.' using errcode = 'P0002';
  end if;
end;
$$;

-- ------------------------------------------------------------------
-- Privileges: service_role is the only trusted invocation path
-- ------------------------------------------------------------------
revoke all on function public.set_studio_member_role_atomic(uuid, uuid, uuid, text)
  from public, anon, authenticated;
revoke all on function public.remove_studio_member_atomic(uuid, uuid, uuid)
  from public, anon, authenticated;

grant execute on function public.set_studio_member_role_atomic(uuid, uuid, uuid, text)
  to service_role;
grant execute on function public.remove_studio_member_atomic(uuid, uuid, uuid)
  to service_role;
