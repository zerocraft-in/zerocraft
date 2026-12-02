-- Commerce DB: Products (Zerocraft Merch)
create table if not exists public.products (
  id                      uuid default gen_random_uuid() primary key,
  name                    text not null,
  slug                    text not null unique,
  description             text,
  price_paise             integer not null check (price_paise >= 0),
  compare_at_price_paise  integer,
  cost_paise              integer,
  sku                     text unique,
  barcode                 text,
  category                text,
  images                  text[] default '{}',
  tags                    text[] default '{}',
  status                  text not null default 'draft'
                            check (status in ('draft','active','archived')),
  track_inventory         boolean default true,
  stock_quantity          integer not null default 0,
  low_stock_threshold     integer default 5,
  weight_grams            integer,
  seo_title               text,
  seo_description         text,
  created_at              timestamptz default now() not null,
  updated_at              timestamptz default now() not null
);

alter table public.products enable row level security;

create policy "Public can view active products"
  on public.products for select
  using (status = 'active');

create policy "Service role can manage products"
  on public.products for all
  using (auth.role() = 'service_role');

create or replace function commerce_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger products_updated_at
  before update on public.products
  for each row execute procedure commerce_set_updated_at();
