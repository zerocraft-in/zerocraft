-- Platform DB: Workspace membership
--
-- Links a profile to a workspace with a role. The profile table already
-- carries a global role; this table scopes membership (and role) per
-- workspace so a user can be an owner in one workspace and staff in another.

create table if not exists public.workspace_members (
  id           uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete cascade not null,
  profile_id   uuid references public.profiles(id) on delete cascade not null,
  role         text not null default 'viewer'
                check (role in ('owner','admin','editor','viewer')),
  created_at   timestamptz default now() not null,
  updated_at   timestamptz default now() not null,
  unique (workspace_id, profile_id)
);

alter table public.workspace_members enable row level security;

create policy "Members can view membership in their workspaces"
  on public.workspace_members for select
  using (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (p.id = profile_id or public.current_user_role() in ('owner','admin'))
    )
  );

create policy "Admins can manage membership"
  on public.workspace_members for all
  using (public.current_user_role() in ('owner','admin'))
  with check (public.current_user_role() in ('owner','admin'));

create trigger workspace_members_updated_at
  before update on public.workspace_members
  for each row execute procedure public.set_updated_at();
