-- Trigger functions are invoked by PostgreSQL's trigger mechanism and do not
-- need to be callable as PostgREST RPCs.
revoke all on function public.enforce_workspace_last_owner()
  from public, anon, authenticated;
