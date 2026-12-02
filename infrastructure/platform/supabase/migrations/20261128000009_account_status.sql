-- Platform DB: account status helpers
--
-- Two small server-side helpers the admin settings pages need:
--   1. whether the signed-in account has a password set
--   2. keeping public.profiles.email in step with auth.users.email
--      when an email change is confirmed

-- -------------------------------------------------------------- password --

-- True when the account has a password (not only an email one-time code).
-- The password hash never leaves the database — only the boolean does.
create or replace function public.has_password()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and coalesce(u.encrypted_password, '') <> ''
  );
$$;

grant execute on function public.has_password() to authenticated;

-- ----------------------------------------------------------- email sync --

-- An email change is only applied to auth.users once the new address is
-- confirmed, and the signup trigger only fires on insert. This trigger keeps
-- the profile's address in step with the confirmed one.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
       set email = new.email
     where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute procedure public.handle_user_email_change();
