-- Commerce DB: Payments
--
-- Records of payment attempts tied to orders. Amounts are stored in paise.
-- Client-submitted totals are never trusted; this table is written by
-- server-side webhook handlers only.

create table if not exists public.payments (
  id             uuid default gen_random_uuid() primary key,
  order_id       uuid references public.orders(id) on delete set null,
  provider       text not null check (provider in ('razorpay','stripe','cod','cash')),
  provider_id    text,
  amount_paise   integer not null check (amount_paise >= 0),
  currency       text not null default 'INR',
  status         text not null default 'pending'
                  check (status in ('pending','paid','failed','refunded')),
  raw_response   jsonb not null default '{}'::jsonb,
  created_at     timestamptz default now() not null,
  updated_at     timestamptz default now() not null
);

alter table public.payments enable row level security;

create policy "Service role manages payments"
  on public.payments for all using (auth.role() = 'service_role');

create trigger payments_updated_at
  before update on public.payments
  for each row execute procedure commerce_set_updated_at();
