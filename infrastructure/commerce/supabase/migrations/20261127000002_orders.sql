-- Commerce DB: Orders + Order Items
create table if not exists public.orders (
  id               uuid default gen_random_uuid() primary key,
  order_number     text not null unique,
  customer_id      uuid,
  customer_email   text not null,
  customer_name    text not null,
  customer_phone   text,
  status           text not null default 'pending'
                     check (status in ('pending','confirmed','processing','shipped','delivered','cancelled','refunded')),
  payment_status   text not null default 'pending'
                     check (payment_status in ('pending','paid','failed','refunded')),
  subtotal_paise   integer not null default 0,
  discount_paise   integer not null default 0,
  shipping_paise   integer not null default 0,
  tax_paise        integer not null default 0,
  total_paise      integer not null default 0,
  shipping_address jsonb,
  payment_provider text check (payment_provider in ('razorpay','stripe','cod','cash')),
  payment_id       text,
  tracking_number  text,
  notes            text,
  created_at       timestamptz default now() not null,
  updated_at       timestamptz default now() not null
);

create table if not exists public.order_items (
  id              uuid default gen_random_uuid() primary key,
  order_id        uuid references public.orders(id) on delete cascade not null,
  product_id      uuid references public.products(id) on delete set null,
  product_name    text not null,
  product_sku     text,
  quantity        integer not null check (quantity > 0),
  unit_price_paise integer not null,
  total_paise     integer not null,
  created_at      timestamptz default now() not null
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Customers view own orders
create policy "Customers view own orders"
  on public.orders for select
  using (customer_email = (select email from auth.users where id = auth.uid()));

-- Service role full access
create policy "Service role manages orders"
  on public.orders for all using (auth.role() = 'service_role');

create policy "Service role manages order items"
  on public.order_items for all using (auth.role() = 'service_role');

create trigger orders_updated_at
  before update on public.orders
  for each row execute procedure commerce_set_updated_at();
