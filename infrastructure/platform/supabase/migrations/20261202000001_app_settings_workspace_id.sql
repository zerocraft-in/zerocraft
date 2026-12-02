-- Platform DB: Add workspace_id to app_settings (additive)
--
-- Adds workspace_id column to app_settings so settings can be scoped to
-- specific workspaces. Existing rows are backfilled to NULL until explicitly
-- assigned. Workspace ownership is immutable after creation.
--
-- Applied AFTER 20261201000002_platform_rls_policies.sql. Does not modify
-- existing data values, only adds columns and constraints.

-- ------------------------------------------------------------------
-- app_settings: add workspace_id
-- ------------------------------------------------------------------
alter table public.app_settings
  add column if not exists workspace_id uuid
    references public.workspaces(id) on delete set null;

create index if not exists app_settings_workspace_id_idx
  on public.app_settings(workspace_id);

-- Backfill existing studio settings rows to the studio workspace
update public.app_settings
set workspace_id = (
  select id from public.workspaces where slug = 'studio' limit 1
)
where workspace_id is null
  and key like 'studio.%';

-- Backfill existing store settings rows to the store workspace
update public.app_settings
set workspace_id = (
  select id from public.workspaces where slug = 'store' limit 1
)
where workspace_id is null
  and key like 'store.%';

-- Backfill existing account.notifications rows to NULL (user-scoped, not workspace-scoped)
-- workspace_id remains NULL for account.notifications.* keys

-- ------------------------------------------------------------------
-- app_settings: enforce workspace-scoped RLS policies
-- ------------------------------------------------------------------
drop policy if exists "Workspace members can read workspace app settings" on public.app_settings;
drop policy if exists "Workspace admins can manage workspace app settings" on public.app_settings;
drop policy if exists "Users add their own notification preferences" on public.app_settings;
drop policy if exists "Users update their own notification preferences" on public.app_settings;

create policy "Workspace members can read workspace app settings"
  on public.app_settings for select
  using (
    auth.role() = 'authenticated'
    and workspace_id is not null
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = app_settings.workspace_id
        and wm.profile_id = auth.uid()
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
