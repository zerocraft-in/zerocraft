-- Commerce DB: Remove non-deterministic LIMIT 1 from store_members RLS (additive)
--
-- Replaces LIMIT 1 subqueries without ORDER BY from
-- 20261202000001_store_members_security.sql which could arbitrarily select
-- one of a caller's multiple store memberships.
--
-- Uses EXISTS-based checks that validate caller membership against the
-- specific store row being accessed, eliminating arbitrary selection.
--
-- Applied AFTER 20261202000001_store_members_security.sql.

-- ------------------------------------------------------------------
-- store_members: replace LIMIT 1 with EXISTS-based tenant scoping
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
    and exists (
      select 1 from public.store_members sm
      where sm.auth_user_id = auth.uid()
        and sm.store_id = store_members.store_id
    )
    and (
      -- Allow owners/admins to update any member in the same store
      exists (
        select 1 from public.store_members sm
        where sm.store_id = store_members.store_id
          and sm.auth_user_id = auth.uid()
          and sm.role in ('owner', 'admin')
      )
      -- Members can only update their own non-role fields
      or (
        auth.uid() = store_members.auth_user_id
        and not exists (
          select 1 from public.store_members sm
          where sm.id <> store_members.id
            and sm.auth_user_id = auth.uid()
            and sm.store_id = store_members.store_id
            and sm.role <> store_members.role
        )
      )
    )
  );
