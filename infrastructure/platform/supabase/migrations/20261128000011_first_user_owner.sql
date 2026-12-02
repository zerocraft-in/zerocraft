-- Platform DB: the first account owns the workspace
--
-- New sign-ups were all created as `viewer`, which left the platform without
-- anybody able to manage members or settings. The first profile created now
-- becomes the owner; everyone after that joins as a viewer.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url',
    case
      when not exists (select 1 from public.profiles where role = 'owner')
      then 'owner'
      else 'viewer'
    end
  );
  return new;
end;
$$;

-- The operator account that runs the platform.
update public.profiles set role = 'owner' where email = 'ivd.maran@gmail.com';
