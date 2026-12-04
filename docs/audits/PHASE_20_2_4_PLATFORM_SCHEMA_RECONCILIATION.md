# ZeroCraft Admin — Phase 20.2.4 Platform Schema Reconciliation

## Scope

This is a source-only reconciliation of Platform migrations against the sanitized live evidence recorded in `PHASE_20_2_3_COMPUTER_USE_EXECUTION_REPORT.md`. No Supabase connection, SQL execution, migration, or browser interaction occurred in this phase.

Verified project identity: `zerocraft-platform` / `dmykyvgmhvhcjzostsjp`.

## Expected Platform schema from migrations

The migration history defines these public tables:

| Table | Defining migration | Ownership / relationship fields relevant to the approved evidence |
|---|---|---|
| `profiles` | `20261127000001_profiles.sql` | Global identity; `id`, global `role` |
| `clients` | `20261127000002_clients.sql` | `created_by`; `workspace_id` added later |
| `blog_posts` | `20261127000003_blog_posts.sql` | `author_id`; `workspace_id` added later |
| `support_tickets` | `20261127000004_support_tickets.sql` | `client_id`, `assigned_to`; `workspace_id` added later |
| `project_templates` | `20261127000005_project_templates.sql` | No original tenant field; `workspace_id` added later without a backfill |
| `invoices` | `20261127000006_invoices.sql` | `client_id`, `created_by`; `workspace_id` added later |
| `app_settings` | `20261128000007_app_settings.sql` | `key`; `workspace_id` added by `20261202000001_app_settings_workspace_id.sql` |
| `workspaces` | `20261129000001_workspaces.sql` | `owner_id`, `slug`, `kind` |
| `workspace_members` | `20261129000002_workspace_members.sql` | `workspace_id`, `profile_id`, workspace-scoped `role` |
| `audit_logs` | `20261129000003_audit_logs.sql` | Nullable `workspace_id`, `actor_id` |
| `notifications` | `20261129000004_notifications.sql` | Required `user_id`, nullable `workspace_id` |
| `media` | `20261129000005_media.sql` | Nullable `workspace_id`, `uploader_id` |

The ownership-column migration `20261201000001_add_workspace_id_to_tables.sql` adds nullable `workspace_id` foreign keys to `clients`, `blog_posts`, `support_tickets`, `project_templates`, and `invoices`. It explicitly does not assign existing rows. `20261202000001_app_settings_workspace_id.sql` adds `app_settings.workspace_id` and contains data updates; its applied status cannot be inferred from source alone.

## Live evidence comparison

| Evidence/query | Observed live result | Source expectation | Classification |
|---|---|---|---|
| `P-SCHEMA-01` | 7 rows: `app_settings`, `blog_posts`, `clients`, `invoices`, `profiles`, `project_templates`, `support_tickets`; returned rows showed RLS enabled and not forced | 12 expected tables | **Migration not applied / history uncertain**; also possible schema drift |
| `P-OWN-01` | `clients.workspace_id` missing | Added by `20261201000001_add_workspace_id_to_tables.sql` | **Missing from live schema**; likely later migration absent, but ledger not verified |
| `P-MEM-01` | `public.workspaces` missing | Created by `20261129000001_workspaces.sql` | **Missing from live schema** |
| `P-CREATOR-01` | 4 aggregate rows, all totals/null/missing counts 0 | Base creator/author/assignment fields exist in the seven returned tables | **PASS for this narrow aggregate check**; it does not prove tenant ownership |
| `P-PARENT-01` | `support_tickets.workspace_id` missing | Added by `20261201000001_add_workspace_id_to_tables.sql` | **Missing from live schema** |
| `P-TEMPLATE-01` | `project_templates.workspace_id` missing | Added by `20261201000001_add_workspace_id_to_tables.sql` | **Missing from live schema**; template ownership remains unresolved |

The live set is consistent with a database that has the initial migrations through the 20261128 family but not the 20261129 workspace family or later ownership migrations. This is a hypothesis, not an applied-history finding.

## Migration dependency and ordering review

Static dependencies are:

1. `profiles` and `set_updated_at` precede workspace and membership migrations.
2. `workspaces` precedes `workspace_members`, audit logs, notifications, and media.
3. `workspace_members` and `workspaces` precede workspace-scoped RLS.
4. `20261130000001_workspace_scoped_rls.sql` precedes `20261201000001_add_workspace_id_to_tables.sql` and the replacement `20261201000002_platform_rls_policies.sql`.
5. `20261202000001_app_settings_workspace_id.sql` depends on `workspaces` and contains updates that require an explicit ownership decision for existing settings.
6. `20261203000004_audit_log_null_workspace_visibility.sql` depends on `audit_logs` and membership/RLS objects.
7. The 20261204 owner-protection and app-settings corrections depend on workspace membership and prior policies.

No source file proves which migrations were applied to the live project. The exact ledger, checksum/history, and failure status are missing.

## Required human evidence

- Read-only migration ledger for `dmykyvgmhvhcjzostsjp`, including applied timestamps and failed/pending status.
- Read-only catalog evidence for the 12 expected tables and the six added `workspace_id` columns.
- If the ledger says applied but objects are absent, a migration failure/rollback or schema-drift investigation by the database operator.
- Explicit decisions for NULL workspace ownership, `project_templates`, audit/media visibility, and parent-child ownership before any backfill or RLS remediation.

## Decision

Platform reconciliation is **PARTIALLY COMPLETE — EVIDENCE MISSING**. Source expectations and live failures are reconciled, but applied migration history and authoritative live catalog evidence are unavailable.
