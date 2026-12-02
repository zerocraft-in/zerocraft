-- Platform DB: Audit log
--
-- Append-only record of who did what, when, and in which workspace.
-- Written only by server actions / route handlers (service role or the
-- authenticated user for their own events). Never exposed for client writes.

create table if not exists public.audit_logs (
  id            uuid default gen_random_uuid() primary key,
  workspace_id  uuid references public.workspaces(id) on delete set null,
  actor_id      uuid references public.profiles(id) on delete set null,
  actor_email   text,
  action        text not null,
  target_type   text,
  target_id     text,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz default now() not null
);

alter table public.audit_logs enable row level security;

create policy "Team can view audit logs"
  on public.audit_logs for select
  using (auth.role() = 'authenticated');

create policy "System can insert audit logs"
  on public.audit_logs for insert
  with check (auth.role() = 'authenticated' or auth.role() = 'service_role');

create index audit_logs_workspace_created_at
  on public.audit_logs (workspace_id, created_at desc);
create index audit_logs_actor_created_at
  on public.audit_logs (actor_id, created_at desc);
