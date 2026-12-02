-- Platform DB: scoped access to app settings
--
-- 20261128000007_app_settings.sql gave every signed-in user read access to
-- every settings row and reserved all writes for admins. That is wrong for
-- account settings, which belong to one person.
--
-- The rules now are:
--   * workspace settings  -> readable by the team, writable by admins
--   * account.notifications.<user id> -> readable and writable by that user

drop policy if exists "Team can read app settings" on public.app_settings;
drop policy if exists "Admins can manage app settings" on public.app_settings;

create policy "Team can read workspace app settings"
  on public.app_settings for select
  using (
    auth.role() = 'authenticated'
    and (
      key not like 'account.notifications.%'
      or key = 'account.notifications.' || auth.uid()::text
    )
  );

create policy "Users add their own notification preferences"
  on public.app_settings for insert
  with check (key = 'account.notifications.' || auth.uid()::text);

create policy "Users update their own notification preferences"
  on public.app_settings for update
  using (key = 'account.notifications.' || auth.uid()::text)
  with check (key = 'account.notifications.' || auth.uid()::text);

create policy "Admins can manage workspace app settings"
  on public.app_settings for all
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('owner', 'admin')
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('owner', 'admin')
  ));
