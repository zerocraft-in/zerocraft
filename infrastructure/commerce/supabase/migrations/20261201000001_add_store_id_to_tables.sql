-- Commerce DB: Add store_id to workspace-owned tables (additive)
--
-- Adds store_id column and foreign key to tables that currently lack
-- store ownership. Existing rows are left NULL (unassigned) until
-- explicitly assigned. Store ownership is immutable after creation.
--
-- Applied AFTER 20261130000001_workspace_scoped_rls.sql. Does not modify
-- existing data values, only adds columns and constraints.
-- No blanket backfill: every row requires an explicit business-owner
-- decision (PH26-D06, PH26-D07) before store_id is assigned.

-- ------------------------------------------------------------------
-- Create stores table (commerce equivalent of platform workspaces)
-- ------------------------------------------------------------------
create table if not exists public.stores (
  id          uuid default gen_random_uuid() primary key,
  slug        text not null unique,
  name        text not null,
  owner_id    uuid,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.stores enable row level security;

-- Insert default store (slug 'store' matches platform workspace slug)
insert into public.stores (slug, name)
values ('store', 'Zerocraft Store')
on conflict (slug) do nothing;

-- ------------------------------------------------------------------
-- products: add store_id
-- ------------------------------------------------------------------
alter table public.products
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists products_store_id_idx
  on public.products(store_id);

-- ------------------------------------------------------------------
-- orders: add store_id
-- ------------------------------------------------------------------
alter table public.orders
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists orders_store_id_idx
  on public.orders(store_id);

-- ------------------------------------------------------------------
-- store_customers: add store_id
-- ------------------------------------------------------------------
alter table public.store_customers
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists store_customers_store_id_idx
  on public.store_customers(store_id);

-- ------------------------------------------------------------------
-- warehouses: add store_id
-- ------------------------------------------------------------------
alter table public.warehouses
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists warehouses_store_id_idx
  on public.warehouses(store_id);

-- ------------------------------------------------------------------
-- store_members: add store_id
-- ------------------------------------------------------------------
alter table public.store_members
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists store_members_store_id_idx
  on public.store_members(store_id);

-- ------------------------------------------------------------------
-- inventory_movements: add store_id (inherits from product/warehouse)
-- ------------------------------------------------------------------
alter table public.inventory_movements
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists inventory_movements_store_id_idx
  on public.inventory_movements(store_id);

-- ------------------------------------------------------------------
-- payments: add store_id (inherits from order)
-- ------------------------------------------------------------------
alter table public.payments
  add column if not exists store_id uuid
    references public.stores(id) on delete set null;

create index if not exists payments_store_id_idx
  on public.payments(store_id);