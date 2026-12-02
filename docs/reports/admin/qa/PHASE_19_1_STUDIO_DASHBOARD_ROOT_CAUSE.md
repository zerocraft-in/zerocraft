# ZeroCraft Admin — Phase 19.1 Studio Dashboard Root Cause

## Scope

- Affected route: `/studio/dashboard`
- Baseline commit verified: `7cd3eb83fb831936f5f55ba2002ff31e61fa4736`
- Source of truth: Phase 19 live QA reports in this directory
- Investigation was local and read-only with respect to production systems.

## Confirmed rendering path

1. `apps/admin/middleware.ts` refreshes the Supabase session and redirects unauthenticated requests to `/login`.
2. `apps/admin/app/(shell)/layout.tsx` calls `getSession()` and renders `ShellChrome` for an authenticated request.
3. `apps/admin/app/(shell)/studio/dashboard/page.tsx` calls `getSession()` again and creates the Platform service-role client with `createPlatformAdminClient()`.
4. The page starts four Platform queries for clients, open tickets, published posts, and paid invoices.
5. The page previously used `Promise.all()` without handling rejected promises or Supabase error objects.
6. `apps/admin/app/(shell)/error.tsx` previously returned `null` for any error in the shell route segment.
7. `apps/admin/app/(shell)/loading.tsx` previously returned `null` during loading.

## Root cause

The shell-only symptom was caused by an unsafe failure presentation path:

- Any rejected dashboard query or Platform client initialization failure could reject the server component render.
- The nearest route error boundary rendered `null`, leaving the already-rendered authenticated shell and breadcrumb visible with no dashboard content.
- While the server component was pending, the route loading boundary also rendered `null`, making loading indistinguishable from a blank failure.
- Supabase query error objects were not surfaced to the page, and one failed query could abort the entire `Promise.all()` batch.

This is a rendering/error-boundary defect around the Platform data path, not a Platform/Commerce mix-up. The Studio route uses `createPlatformAdminClient()` only; the Store route remains on `createCommerceAdminClient()`.

## Authentication and security findings

- The shell continues to require a session.
- The dashboard now explicitly redirects to `/login` if its own session check returns no user.
- Service-role credentials remain in the server-only database package and are not moved to client code.
- No RLS, ownership, migration, environment, or production infrastructure changes were made.

## Evidence limits

Phase 19’s connected browser surface did not expose sanitized console/network logs, so the exact individual Supabase exception from the production occurrence could not be recovered. The null error/loading boundaries and uncaught async path are confirmed in source and directly explain the observed shell-only state.
