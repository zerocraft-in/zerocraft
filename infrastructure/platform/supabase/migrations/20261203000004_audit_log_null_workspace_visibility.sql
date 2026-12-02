-- Platform DB: Audit log NULL-workspace visibility restriction (additive)
--
-- Restricts visibility of NULL-workspace audit rows to the actor only.
-- Previously, all authenticated users could read rows where workspace_id IS NULL,
-- which exposed account-level audit events (profile, email, password, MFA) to
-- every workspace member.
--
-- Applied AFTER 20261201000002_platform_rls_policies.sql.

-- ------------------------------------------------------------------
-- audit_logs: restrict NULL-workspace rows to the actor
-- ------------------------------------------------------------------
drop policy if exists "Workspace members can view audit logs" on public.audit_logs;

create policy "Workspace members can view audit logs"
  on public.audit_logs for select
  using (
    auth.role() = 'authenticated'
    and (
      -- NULL-workspace (account-level) rows are visible only to the actor.
      (workspace_id is null and actor_id = auth.uid())
      or (
        workspace_id is not null
        and exists (
          select 1 from public.workspace_members wm
          where wm.workspace_id = audit_logs.workspace_id
            and wm.profile_id = auth.uid()
        )
      )
    )
  );
