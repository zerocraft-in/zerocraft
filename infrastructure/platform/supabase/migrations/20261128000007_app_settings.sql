-- Platform DB: App settings (key/value configuration) + session introspection
--
-- Settings are grouped by key prefix:
--   studio.general | studio.branding | studio.integrations | account.notifications
--
-- Sessions: Supabase exposes no public API to list a user's sessions
-- (`/admin/users/{id}/sessions` does not exist and the `auth` schema is not
-- exposed to PostgREST). The two functions below are the only way to show a
-- user their own real sessions. Both are strictly scoped to `auth.uid()`.

-- ---------------------------------------------------------------- settings --

create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.app_settings enable row level security;

drop policy if exists "Team can read app settings" on public.app_settings;
drop policy if exists "Admins can manage app settings" on public.app_settings;

create policy "Team can read app settings"
  on public.app_settings for select
  using (auth.role() = 'authenticated');

create policy "Admins can manage app settings"
  on public.app_settings for all
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('owner','admin')
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('owner','admin')
  ));

drop trigger if exists app_settings_updated_at on public.app_settings;

create trigger app_settings_updated_at
  before update on public.app_settings
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------- sessions --

-- Every active session for the signed-in user, with the device and network
-- metadata GoTrue itself records.
create or replace function public.list_user_sessions()
returns table (
  id           uuid,
  created_at   timestamptz,
  refreshed_at timestamp,
  not_after    timestamptz,
  user_agent   text,
  ip_address   text,
  aal          text,
  is_current   boolean
)
language sql
security definer
set search_path = ''
as $$
  with claims as (
    select nullif(
      nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'session_id',
      ''
    )::uuid as current_session_id
  )
  select
    s.id,
    s.created_at,
    s.refreshed_at,
    s.not_after,
    s.user_agent,
    host(s.ip),
    s.aal::text,
    coalesce(s.id = claims.current_session_id, false)
  from auth.sessions s
  cross join claims
  where s.user_id = auth.uid()
    -- `not_after` is NULL for ordinary sessions: GoTrue only sets it when a
    -- session has a hard lifetime.
    and (s.not_after is null or s.not_after > now())
    -- A session is only alive while it still has an unrevoked refresh token.
    and exists (
      select 1
      from auth.refresh_tokens rt
      where rt.session_id = s.id
        and rt.user_id = auth.uid()::text
        and rt.revoked = false
    )
  order by s.refreshed_at desc;
$$;

grant execute on function public.list_user_sessions() to authenticated;

-- Revoke one of the caller's *other* sessions.
--
-- This mirrors exactly what GoTrue's own logout handler does: it deletes the
-- session's refresh-token row and then the session row. Setting
-- `refresh_tokens.revoked = true` is NOT enough — this GoTrue version does
-- not check that column when refreshing, so the token would still work.
--
-- The current session is rejected on purpose: ending it is a different flow
-- (and needs the local cookie cleared too).
create or replace function public.revoke_user_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current uuid;
  v_deleted integer;
begin
  if p_session_id is null then
    return false;
  end if;

  select nullif(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'session_id',
    ''
  )::uuid
    into v_current;

  if p_session_id = v_current then
    raise exception 'Cannot revoke the session making this request.';
  end if;

  delete from auth.refresh_tokens
   where session_id = p_session_id
     and user_id = auth.uid()::text;

  get diagnostics v_deleted = row_count;

  delete from auth.sessions
   where id = p_session_id
     and user_id = auth.uid();

  return v_deleted > 0;
end;
$$;

grant execute on function public.revoke_user_session(uuid) to authenticated;
