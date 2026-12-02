-- Platform DB: Clients
create table if not exists public.clients (
  id          uuid default gen_random_uuid() primary key,
  name        text not null,
  email       text,
  phone       text,
  company     text,
  website     text,
  notes       text,
  status      text not null default 'active'
                check (status in ('active','inactive','lead')),
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.clients enable row level security;

create policy "Team can manage clients"
  on public.clients for all
  using (auth.role() = 'authenticated');

create trigger clients_updated_at
  before update on public.clients
  for each row execute procedure public.set_updated_at();
