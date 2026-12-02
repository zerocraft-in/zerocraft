-- Platform DB: Workspaces / organizations
--
-- A workspace is a billing and access boundary. Zerocraft ships two
-- built-in workspaces (studio, store), but this table lets the platform
-- represent any workspace uniformly so workspace-level RBAC and membership
-- can be enforced in the database, not only in client UI.

create table if not exists public.workspaces (
  id          uuid default gen_random_uuid() primary key,
  slug        text not null unique,
  name        text not null,
  kind        text not null default 'custom'
               check (kind in ('studio','store','custom')),
  owner_id    uuid references public.profiles(id) on delete set null,
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.workspaces enable row level security;

-- Built-in workspaces. Slugs are referenced by the admin UI and middleware.
insert into public.workspaces (slug, name, kind)
values
  ('studio', 'Zerocraft Studio', 'studio'),
  ('store',  'Zerocraft Store',  'store')
on conflict (slug) do nothing;

create policy "Team can view workspaces"
  on public.workspaces for select
  using (auth.role() = 'authenticated');

create policy "Admins can manage workspaces"
  on public.workspaces for all
  using (public.current_user_role() in ('owner', 'admin'))
  with check (public.current_user_role() in ('owner', 'admin'));

create trigger workspaces_updated_at
  before update on public.workspaces
  for each row execute procedure public.set_updated_at();
