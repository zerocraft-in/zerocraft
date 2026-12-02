-- Commerce DB: Store Customers
create table if not exists public.store_customers (
  id            uuid default gen_random_uuid() primary key,
  auth_user_id  uuid unique,
  email         text not null unique,
  full_name     text,
  phone         text,
  total_orders  integer default 0,
  total_spent_paise integer default 0,
  addresses     jsonb default '[]',
  created_at    timestamptz default now() not null,
  updated_at    timestamptz default now() not null
);

alter table public.store_customers enable row level security;

create policy "Customers view own record"
  on public.store_customers for select
  using (auth_user_id = auth.uid());

create policy "Service role manages customers"
  on public.store_customers for all using (auth.role() = 'service_role');

create trigger store_customers_updated_at
  before update on public.store_customers
  for each row execute procedure commerce_set_updated_at();
