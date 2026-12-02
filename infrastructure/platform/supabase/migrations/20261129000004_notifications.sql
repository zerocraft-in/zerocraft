-- Platform DB: Notifications
--
-- User-scoped notification preferences and a notification inbox.
-- `app_settings` already stores per-user notification preferences under
-- the `account.notifications.<user id>` key; this table is the inbox of
-- delivered notifications.

create table if not exists public.notifications (
  id           uuid default gen_random_uuid() primary key,
  user_id      uuid references public.profiles(id) on delete cascade not null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  type         text not null,
  title        text not null,
  body         text,
  read         boolean not null default false,
  link         text,
  created_at   timestamptz default now() not null
);

alter table public.notifications enable row level security;

create policy "Users view their own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users insert their own notifications"
  on public.notifications for insert
  with check (auth.uid() = user_id);

create policy "Users mark their own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index notifications_user_read_created_at
  on public.notifications (user_id, read, created_at desc);
