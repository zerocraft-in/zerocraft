-- Platform DB: Correct app_settings workspace-to-key ownership resolution (additive)
--
-- Replaces the incorrect `w.slug = key::text` comparison from
-- 20261202000001_app_settings_workspace_id.sql which compared a workspace
-- slug (e.g. 'studio') against the full settings key (e.g. 'studio.general'),
-- causing all workspace-scoped settings reads/writes to fail.
--
-- Uses split_part(key, '.', 1) to extract the workspace slug from the key
-- prefix (e.g. split_part('studio.general', '.', 1) = 'studio').
--
-- Applied AFTER 20261202000001_app_settings_workspace_id.sql.

-- ------------------------------------------------------------------
-- app_settings: correct workspace-scoped RLS policies
-- ------------------------------------------------------------------
drop policy if exists "Team can read workspace app settings" on public.app_settings;
drop policy if exists "Admins can manage workspace app settings" on public.app_settings;
drop policy if exists "Workspace members can read workspace app settings" on public.app_settings;
drop policy if exists "Workspace admins can manage workspace app settings" on public.app_settings;
drop policy if exists "Users can read their own notification preferences" on public.app_settings;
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
        and w.slug = split_part(app_settings.key, '.', 1)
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
        and w.slug = split_part(app_settings.key, '.', 1)
        and wm.role in ('owner', 'admin')
    )
  );

create policy "Users can read their own notification preferences"
  on public.app_settings for select
  using (
    auth.role() = 'authenticated'
    and key like 'account.notifications.%'
    and key = 'account.notifications.' || auth.uid()::text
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