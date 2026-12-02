-- Commerce DB: Inventory movements
--
-- Every stock change is recorded here (adjustments, receipts, sales,
-- returns). Stock quantity on `products` is the current value; this table
-- is the immutable, auditable ledger.

create table if not exists public.inventory_movements (
  id                uuid default gen_random_uuid() primary key,
  product_id        uuid references public.products(id) on delete set null,
  warehouse_id      uuid references public.warehouses(id) on delete set null,
  type              text not null
                       check (type in ('adjustment','receipt','sale','return','damage')),
  quantity_delta    integer not null,
  quantity_after    integer not null,
  reference_type    text,
  reference_id      text,
  notes             text,
  created_by        uuid,
  created_at        timestamptz default now() not null
);

alter table public.inventory_movements enable row level security;

create policy "Service role manages inventory movements"
  on public.inventory_movements for all using (auth.role() = 'service_role');

create index inventory_movements_product_created_at
  on public.inventory_movements (product_id, created_at desc);
