# Phase 20.1 — Database Function Remediation

## Status

**PROPOSED — HUMAN APPROVAL REQUIRED**

No function was replaced or executed.

## Unsafe functions

Affected files:

- infrastructure/platform/supabase/migrations/20261204000001_studio_atomic_last_owner_protection.sql
- infrastructure/commerce/supabase/migrations/20261203000003_atomic_last_owner_protection.sql

Affected functions include set_studio_member_role_atomic, remove_studio_member_atomic, set_store_member_role_atomic, and remove_store_member_atomic.

## Required design

The safe function contract should not trust a caller-supplied user ID:

1. Derive caller identity from auth.uid() inside the function.
2. Reject NULL auth.uid().
3. Resolve the caller's membership for the supplied workspace/store.
4. Require owner/admin membership for member-management operations.
5. Validate the target row belongs to the same tenant.
6. Validate the new role against the approved role set.
7. Prevent self-demotion/removal and last-owner removal under an advisory lock.
8. Keep search_path empty and schema-qualify every relation/function.
9. Revoke EXECUTE from public and grant only to authenticated.
10. Add tests for forged caller IDs, non-members, staff, cross-tenant targets, invalid roles, and concurrent last-owner changes.

If a caller parameter is retained for compatibility, the first statement must reject it unless it equals auth.uid(). Deriving the caller and removing the parameter is safer.

## SECURITY DEFINER assessment

SECURITY DEFINER may be necessary for the atomic operation to update membership rows while RLS is active, but it expands privilege. It must remain narrowly scoped, use an empty search_path, use fully qualified names, validate auth.uid(), and have no public EXECUTE grant. The final design must be reviewed and tested in isolated staging.

Classification: **PROPOSED — HUMAN APPROVAL REQUIRED**.

## Migration defect

The exact defect is in infrastructure/commerce/supabase/migrations/20261203000003_atomic_last_owner_protection.sql, inside remove_store_member_atomic. The SELECT assigns the target role into v_target_auth_user_id and v_target_role, but v_target_role is absent from the DECLARE block. The intended behavior is to read the target member identity and role, reject self-removal, protect the final owner, and then delete only the target row in the supplied store.

The repository does not contain deployed migration history, and no database was connected. Therefore it is **NOT VERIFIED** whether this migration has been applied, partially applied, or rejected in either environment. The safe correction depends on that evidence:

1. Check migration history read-only in the relevant isolated/staging project first.
2. If unapplied, correct the migration proposal before applying it in staging.
3. If applied, create a new forward correction migration; never edit history or assume the old file can be replayed.
4. If partially applied or failed, follow the approved recovery/rollback procedure with backup evidence.

Do not edit production migration history or run the correction in this phase.
