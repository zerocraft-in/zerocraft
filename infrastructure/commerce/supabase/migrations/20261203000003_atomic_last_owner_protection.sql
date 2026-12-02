-- Commerce DB: Atomic last-owner protection for store members (additive)
--
-- Provides a SECURITY DEFINER function that performs last-owner checks and
-- mutations inside a single transaction with advisory locking, preventing
-- TOCTOU races when multiple concurrent requests target the last owner.
--
-- The function verifies caller authorization, acquires an advisory lock on
-- the store, checks the last-owner invariant, performs the mutation, and
-- releases the lock — all atomically.
--
-- EXECUTE is restricted to authenticated users; the function itself enforces
-- that callers are store owners/admins before allowing any mutation.
--
-- Applied AFTER 20261202000001_store_members_security.sql.

-- ------------------------------------------------------------------
-- Atomic last-owner-protected member demotion/removal
-- ------------------------------------------------------------------

create or replace function public.set_store_member_role_atomic(
  p_caller_id uuid,
  p_target_id uuid,
  p_store_id uuid,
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
  -- Verify caller is a member of the store and has owner/admin role.
  select sm.role into v_caller_role
  from public.store_members sm
  where sm.auth_user_id = p_caller_id
    and sm.store_id = p_store_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller is not a member of this store.';
  end if;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'Caller is not authorized to manage members in this store.';
  end if;

  -- Acquire advisory lock on the store to prevent concurrent last-owner races.
  perform pg_advisory_xact_lock(hashtext('store_member:' || p_store_id::text));

  -- Fetch the target member's current role.
  select sm.role into v_target_role
  from public.store_members sm
  where sm.id = p_target_id
    and sm.store_id = p_store_id;

  if v_target_role is null then
    raise exception 'Target member not found in this store.';
  end if;

  -- Prevent self-demotion from owner.
  if p_caller_id = (select sm.auth_user_id from public.store_members sm where sm.id = p_target_id limit 1)
     and p_new_role <> 'owner'
     and v_target_role = 'owner' then
    raise exception 'You cannot remove your own owner access.';
  end if;

  -- Count owners in this store after accounting for the target's new role.
  select count(*) into v_owner_count
  from public.store_members sm
  where sm.store_id = p_store_id
    and sm.role = 'owner';

  -- If the target is an owner being demoted, and this is the only owner, reject.
  if v_target_role = 'owner'
     and p_new_role <> 'owner'
     and v_owner_count <= 1 then
    raise exception 'This is the only owner. Give someone else owner access first.';
  end if;

  -- Perform the role update atomically (inside the advisory lock transaction).
  update public.store_members
  set role = p_new_role,
      updated_at = now()
  where id = p_target_id
    and store_id = p_store_id;

  if not found then
    raise exception 'Target member not found in this store.';
  end if;
end;
$$;

-- Restrict EXECUTE to authenticated users only.
revoke all on function public.set_store_member_role_atomic(uuid, uuid, uuid, text) from public;
grant execute on function public.set_store_member_role_atomic(uuid, uuid, uuid, text) to authenticated;

-- ------------------------------------------------------------------
-- Atomic last-owner-protected member removal
-- ------------------------------------------------------------------

create or replace function public.remove_store_member_atomic(
  p_caller_id uuid,
  p_target_id uuid,
  p_store_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_role text;
  v_target_auth_user_id uuid;
  v_owner_count integer;
begin
  -- Verify caller is a member of the store and has owner/admin role.
  select sm.role into v_caller_role
  from public.store_members sm
  where sm.auth_user_id = p_caller_id
    and sm.store_id = p_store_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller is not a member of this store.';
  end if;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'Caller is not authorized to manage members in this store.';
  end if;

  -- Acquire advisory lock on the store to prevent concurrent last-owner races.
  perform pg_advisory_xact_lock(hashtext('store_member:' || p_store_id::text));

  -- Fetch the target member's auth_user_id and role.
  select sm.auth_user_id, sm.role into v_target_auth_user_id, v_target_role
  from public.store_members sm
  where sm.id = p_target_id
    and sm.store_id = p_store_id;

  if v_target_auth_user_id is null then
    raise exception 'Target member not found in this store.';
  end if;

  -- Prevent self-removal.
  if p_caller_id = v_target_auth_user_id then
    raise exception 'You cannot remove your own membership.';
  end if;

  -- Count owners in this store.
  select count(*) into v_owner_count
  from public.store_members sm
  where sm.store_id = p_store_id
    and sm.role = 'owner';

  -- Protect the final owner from removal.
  if v_target_role = 'owner' and v_owner_count <= 1 then
    raise exception 'This is the only owner. Give someone else owner access first.';
  end if;

  -- Remove the store membership row atomically.
  delete from public.store_members
  where id = p_target_id
    and store_id = p_store_id;

  if not found then
    raise exception 'Target member not found in this store.';
  end if;
end;
$$;

-- Restrict EXECUTE to authenticated users only.
revoke all on function public.remove_store_member_atomic(uuid, uuid, uuid) from public;
grant execute on function public.remove_store_member_atomic(uuid, uuid, uuid) to authenticated;
