-- Platform DB: Invoices
create table if not exists public.invoices (
  id              uuid default gen_random_uuid() primary key,
  invoice_number  text not null unique,
  client_id       uuid references public.clients(id) on delete set null,
  status          text not null default 'draft'
                    check (status in ('draft','sent','paid','overdue','cancelled')),
  items           jsonb not null default '[]',
  subtotal_paise  integer not null default 0,
  tax_paise       integer not null default 0,
  total_paise     integer not null default 0,
  due_date        date,
  paid_at         timestamptz,
  notes           text,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz default now() not null,
  updated_at      timestamptz default now() not null
);

alter table public.invoices enable row level security;

create policy "Team can manage invoices"
  on public.invoices for all
  using (auth.role() = 'authenticated');

create trigger invoices_updated_at
  before update on public.invoices
  for each row execute procedure public.set_updated_at();
