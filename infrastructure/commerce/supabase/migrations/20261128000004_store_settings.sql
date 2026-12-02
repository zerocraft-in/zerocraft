-- Commerce DB: Store settings, warehouses and store members
--
-- Settings are grouped by key prefix:
--   store.general | store.inventory | store.payments | store.shipping | store.integrations
--
-- This project is separate from the platform project, so store configuration
-- is physically isolated from Studio configuration.

-- ---------------------------------------------------------------- settings --

create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.app_settings enable row level security;

create policy "Service role manages app settings"
  on public.app_settings for all using (auth.role() = 'service_role');

create trigger store_settings_updated_at
  before update on public.app_settings
  for each row execute procedure commerce_set_updated_at();

-- -------------------------------------------------------------- warehouses --

create table if not exists public.warehouses (
  id          uuid default gen_random_uuid() primary key,
  name        text not null,
  code        text not null unique,
  is_default  boolean not null default false,
  is_active   boolean not null default true,
  address     jsonb not null default '{}'::jsonb,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.warehouses enable row level security;

create policy "Service role manages warehouses"
  on public.warehouses for all using (auth.role() = 'service_role');

create trigger warehouses_updated_at
  before update on public.warehouses
  for each row execute procedure commerce_set_updated_at();

-- At most one default warehouse.
create unique index warehouses_single_default
  on public.warehouses (is_default) where is_default;

-- ------------------------------------------------------------ store members --

-- Staff with access to the store workspace. Distinct from
-- public.store_customers, which records buyers.
create table if not exists public.store_members (
  id           uuid default gen_random_uuid() primary key,
  auth_user_id uuid unique,
  email        text not null unique,
  full_name    text,
  role         text not null default 'viewer'
                 check (role in ('owner','admin','editor','viewer')),
  created_at   timestamptz default now() not null,
  updated_at   timestamptz default now() not null
);

alter table public.store_members enable row level security;

create policy "Service role manages store members"
  on public.store_members for all using (auth.role() = 'service_role');

create trigger store_members_updated_at
  before update on public.store_members
  for each row execute procedure commerce_set_updated_at();
