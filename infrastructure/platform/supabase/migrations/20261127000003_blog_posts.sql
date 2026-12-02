-- Platform DB: Blog Posts (CMS → published to zerocraft.in)
create table if not exists public.blog_posts (
  id              uuid default gen_random_uuid() primary key,
  title           text not null,
  slug            text not null unique,
  excerpt         text,
  content         text,
  cover_image_url text,
  status          text not null default 'draft'
                    check (status in ('draft','published','archived')),
  published_at    timestamptz,
  author_id       uuid references public.profiles(id) on delete set null,
  tags            text[] default '{}',
  seo_title       text,
  seo_description text,
  view_count      integer default 0,
  created_at      timestamptz default now() not null,
  updated_at      timestamptz default now() not null
);

alter table public.blog_posts enable row level security;

-- Public: read published only
create policy "Public can read published posts"
  on public.blog_posts for select
  using (status = 'published');

-- Auth: full CRUD
create policy "Team can manage posts"
  on public.blog_posts for all
  using (auth.role() = 'authenticated');

create trigger blog_posts_updated_at
  before update on public.blog_posts
  for each row execute procedure public.set_updated_at();
