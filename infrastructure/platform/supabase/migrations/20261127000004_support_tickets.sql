-- Platform DB: Support Tickets
create table if not exists public.support_tickets (
  id          uuid default gen_random_uuid() primary key,
  client_id   uuid references public.clients(id) on delete set null,
  subject     text not null,
  description text,
  priority    text not null default 'medium'
                check (priority in ('low','medium','high','urgent')),
  status      text not null default 'open'
                check (status in ('open','in_progress','resolved','closed')),
  assigned_to uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.support_tickets enable row level security;

create policy "Team can manage tickets"
  on public.support_tickets for all
  using (auth.role() = 'authenticated');

create trigger tickets_updated_at
  before update on public.support_tickets
  for each row execute procedure public.set_updated_at();
