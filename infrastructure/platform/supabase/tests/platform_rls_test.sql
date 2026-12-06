begin;
select plan(5);
select ok((select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity) = (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 'all public tables have RLS enabled');
select ok(not has_function_privilege('anon', 'public.enforce_workspace_last_owner()', 'execute'), 'last-owner trigger is not an anon RPC');
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'private helper schema is hidden from anon');
select ok(has_function_privilege('authenticated', 'private.is_workspace_member(uuid)', 'execute'), 'authenticated can evaluate workspace helper');
select ok(exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'workspaces' and policyname = 'Members can view their workspaces'), 'workspace membership policy exists');
select * from finish();
rollback;
