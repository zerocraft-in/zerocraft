-- Platform DB: a non-recursive way to read the caller's role
--
-- The "Admins can view all profiles" policy queries public.profiles from
-- inside a policy on public.profiles. Postgres rejects that as an infinite
-- recursion (42P17), so every authenticated read of `profiles` failed — and
-- with it every read of `app_settings`, whose admin policy checks the same
-- thing. The symptom was a 500 from PostgREST and a settings page that
-- reported "You do not have permission to change these settings" to an owner.
--
-- The helper below is SECURITY DEFINER, so the inner read runs with the
-- owner's privileges and RLS does not apply to it. The policies call the
-- helper instead of querying the table directly.

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.current_user_role() to anon;

-- --------------------------------------------------------------- profiles --

drop policy if exists "Admins can view all profiles" on public.profiles;

create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.current_user_role() in ('owner', 'admin'));

-- A user may edit their own profile, but not their own role. Without the
-- check below, anyone could PATCH their row through PostgREST and make
-- themselves an owner. The helper reads the pre-update row, so the stored
-- role has to stay exactly as it was.
drop policy if exists "Users can update own profile" on public.profiles;

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.current_user_role()
  );

-- ----------------------------------------------------------- app settings --

drop policy if exists "Admins can manage app settings" on public.app_settings;
drop policy if exists "Admins can manage workspace app settings" on public.app_settings;

create policy "Admins can manage workspace app settings"
  on public.app_settings for all
  using (public.current_user_role() in ('owner', 'admin'))
  with check (public.current_user_role() in ('owner', 'admin'));
