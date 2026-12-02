-- Platform DB: avatar storage + bulk session revocation
--
-- Follows 20261128000007_app_settings.sql, which added the session listing
-- and per-session revocation functions.

-- ---------------------------------------------------------------- avatars --

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Avatars live at `<user id>/<file>` so one user can never overwrite
-- another user's file.
drop policy if exists "Avatars are publicly readable" on storage.objects;
create policy "Avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------ session revocation --

-- Sign out every session except the one making the request.
--
-- Uses the same delete-based mechanism as GoTrue's own logout handler:
-- `auth.refresh_tokens.revoked` is not honoured by this GoTrue version, so
-- the rows have to go.
create or replace function public.revoke_other_user_sessions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current uuid;
  v_count integer;
begin
  select nullif(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'session_id',
    ''
  )::uuid
    into v_current;

  delete from auth.refresh_tokens
   where user_id = auth.uid()::text
     and session_id is distinct from v_current;

  get diagnostics v_count = row_count;

  delete from auth.sessions
   where user_id = auth.uid()
     and id is distinct from v_current;

  return v_count;
end;
$$;

grant execute on function public.revoke_other_user_sessions() to authenticated;
