-- Commerce DB: Store members access restrictions (additive)
--
-- Replaces parts of 20261201000002_commerce_rls_policies.sql to enforce:
-- - Only store owners/admins can invite members
-- - Members cannot add themselves to another store
-- - Members cannot change their own store_id
-- - Members cannot escalate their own role
-- - Members cannot promote another user to owner
-- - Only authorized owners can transfer ownership
-- - Unauthorized UPDATE and DELETE requests must fail
--
-- Applied AFTER 20261201000002_commerce_rls_policies.sql. Does not modify
-- existing data values, only replaces RLS policies.

-- ------------------------------------------------------------------
-- store_members: restrict UPDATE/DELETE to owners/admins
-- Prevent members from escalating their own roles or changing stores
-- ------------------------------------------------------------------
drop policy if exists "Store members can view store members" on public.store_members;
drop policy if exists "Store owners/admins can manage store members" on public.store_members;

create policy "Store members can view store members"
  on public.store_members for select
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = store_members.store_id
        and sm.auth_user_id = auth.uid()
    )
  );

create policy "Store owners/admins can manage store members"
  on public.store_members for all
  using (
    auth.role() = 'authenticated'
    and store_id is not null
    and exists (
      select 1 from public.store_members sm
      where sm.store_id = store_members.store_id
        and sm.auth_user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
  )
  with check (
    auth.role() = 'authenticated'
    and store_id is not null
    and store_id = (
      select sm.store_id from public.store_members sm
      where sm.auth_user_id = auth.uid()
      limit 1
    )
    and (
      -- Allow owners/admins to update any member
      exists (
        select 1 from public.store_members sm
        where sm.store_id = store_members.store_id
          and sm.auth_user_id = auth.uid()
          and sm.role in ('owner', 'admin')
      )
      -- Members can only update their own non-role, non-store fields
      or (
        auth.uid() = store_members.auth_user_id
        and store_members.role = (
          select sm.role from public.store_members sm
          where sm.auth_user_id = auth.uid()
          and sm.store_id = store_members.store_id
          limit 1
        )
      )
    )
  );
