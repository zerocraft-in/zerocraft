-- Platform DB: Project Templates (for selling)
create table if not exists public.project_templates (
  id          uuid default gen_random_uuid() primary key,
  name        text not null,
  slug        text not null unique,
  description text,
  category    text not null,
  preview_url text,
  demo_url    text,
  price_paise integer not null default 0,
  status      text not null default 'draft'
                check (status in ('draft','published','archived')),
  tech_stack  text[] default '{}',
  features    text[] default '{}',
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

alter table public.project_templates enable row level security;

create policy "Public can view published templates"
  on public.project_templates for select
  using (status = 'published');

create policy "Team can manage templates"
  on public.project_templates for all
  using (auth.role() = 'authenticated');

create trigger templates_updated_at
  before update on public.project_templates
  for each row execute procedure public.set_updated_at();
