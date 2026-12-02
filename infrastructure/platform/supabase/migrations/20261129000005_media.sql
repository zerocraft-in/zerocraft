-- Platform DB: Media
--
-- Central place for uploaded assets (blog cover images, product images,
-- branding logos). Files live in Supabase Storage; this table records
-- metadata and ownership so media can be listed, reused and audited.

create table if not exists public.media (
  id           uuid default gen_random_uuid() primary key,
  workspace_id uuid references public.workspaces(id) on delete set null,
  uploader_id  uuid references public.profiles(id) on delete set null,
  bucket       text not null,
  path         text not null,
  url          text not null,
  mime_type    text,
  size_bytes   bigint,
  alt_text     text,
  created_at   timestamptz default now() not null
);

alter table public.media enable row level security;

create policy "Team can view media"
  on public.media for select
  using (auth.role() = 'authenticated');

create policy "Users can add their own media"
  on public.media for insert
  with check (auth.uid() = uploader_id);

create index media_workspace_created_at
  on public.media (workspace_id, created_at desc);
