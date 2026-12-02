# ZEROCRAFT ADMIN — PHASE 17.9 PLATFORM OWNERSHIP DESIGN

## Executive Summary

This document corrects and clarifies the platform ownership model for all 6 platform tables that received `workspace_id` columns via migration `20261201000001_add_workspace_id_to_tables.sql`. The previous Phase 17.8 audit contained count errors and misclassified several tables. This document provides the corrected, evidence-based ownership analysis.

## 1. Table Count Correction

**Corrected counts for platform tables with `workspace_id`:**

| Table | workspace_id Column | created_by/author_id | Backfilled? | Classification |
|-------|--------------------|---------------------|-------------|----------------|
| profiles | NO | NO (id IS PK) | N/A | UNSUPPORTED — global table |
| clients | YES | YES (created_by) | NO | PARTIALLY SUPPORTED |
| blog_posts | YES | YES (author_id) | NO | PARTIALLY SUPPORTED |
| support_tickets | YES | NO | NO | PARTIALLY SUPPORTED |
| project_templates | YES | NO | NO | UNSUPPORTED |
| invoices | YES | YES (created_by) | NO | PARTIALLY SUPPORTED |

**Correction:** Previously reported as "5 of 6 tables have created_by." The correct count is: **3 of 5 workspace-owned tables** have a creator column (`created_by` or `author_id`). `support_tickets` has no `created_by` column, and `project_templates` has no `created_by` column. `profiles` has neither column (it is the global reference table).

---

## 2. Table-by-Table Ownership Analysis

### 2.1 profiles

**Migration:** `20261127000001_profiles.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, references auth.users(id) |
| email | text | NOT NULL, unique |
| full_name | text | |
| avatar_url | text | |
| role | text | DEFAULT 'viewer' |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

- **workspace_id column:** NO — profiles is a global table, not workspace-scoped
- **created_by column:** NO — profiles.id IS the primary key, there is no creator
- **Creator identity establishes workspace ownership:** NO — profiles are not workspace-scoped
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — profiles is the global reference table. It is not workspace-scoped and has no workspace_id column. Workspace membership is established through the separate `workspace_members` table.

---

### 2.2 clients

**Migration:** `20261127000002_clients.sql` + `20261201000001_add_workspace_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | NOT NULL |
| email | text | |
| phone | text | |
| company | text | |
| website | text | |
| notes | text | |
| status | text | DEFAULT 'active' |
| created_by | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| workspace_id | uuid | ADDED by 20261201000001, REFERENCES public.workspaces(id) |

- **created_by column:** YES — references public.profiles(id)
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** PARTIALLY — created_by → profiles.id → workspace_members.workspace_id. Requires joining through profiles and workspace_members. Ambiguous for users with multiple workspace memberships.
- **Other ownership evidence:** None

**Classification:** PARTIALLY SUPPORTED — created_by → profiles → workspace_members provides a path to workspace ownership, but is ambiguous for users with multiple workspace memberships. Backfill not performed; all existing rows have workspace_id = NULL.

---

### 2.3 blog_posts

**Migration:** `20261127000003_blog_posts.sql` + `20261201000001_add_workspace_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| title | text | NOT NULL |
| slug | text | NOT NULL, unique |
| excerpt | text | |
| content | text | |
| cover_image_url | text | |
| status | text | DEFAULT 'draft' |
| published_at | timestamptz | |
| author_id | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| tags | text[] | DEFAULT '{}' |
| seo_title | text | |
| seo_description | text | |
| view_count | integer | DEFAULT 0 |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| workspace_id | uuid | ADDED by 20261201000001, REFERENCES public.workspaces(id) |

- **created_by column:** NO — uses `author_id` instead (references public.profiles(id))
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** PARTIALLY — author_id → profiles.id → workspace_members.workspace_id. Same ambiguity for multi-workspace users.
- **Other ownership evidence:** None

**Classification:** PARTIALLY SUPPORTED — author_id → profiles → workspace_members provides a path to workspace ownership, but is ambiguous for users with multiple workspace memberships. Backfill not performed; all existing rows have workspace_id = NULL.

---

### 2.4 support_tickets

**Migration:** `20261127000004_support_tickets.sql` + `20261201000001_add_workspace_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| client_id | uuid | REFERENCES public.clients(id) ON DELETE SET NULL |
| subject | text | NOT NULL |
| description | text | |
| priority | text | DEFAULT 'medium' |
| status | text | DEFAULT 'open' |
| assigned_to | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| resolved_at | timestamptz | |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| workspace_id | uuid | ADDED by 20261201000001, REFERENCES public.workspaces(id) |

- **created_by column:** NO — no creator column exists
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** NO — no created_by column exists. assigned_to references profiles but that's the assignee, not the creator.
- **Other ownership evidence:** client_id references public.clients(id), which has created_by → profiles → workspace_members.workspace_id. Indirect ownership through client relationship.

**Classification:** PARTIALLY SUPPORTED — ownership can be inferred through client_id → clients.created_by → profiles → workspace_members.workspace_id, but this is indirect and ambiguous for multi-workspace scenarios. Backfill not performed; all existing rows have workspace_id = NULL.

**Important:** assigned_to is NOT creator evidence. It identifies who the ticket is assigned to, not who created it.

---

### 2.5 project_templates

**Migration:** `20261127000005_project_templates.sql` + `20261201000001_add_workspace_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | NOT NULL |
| slug | text | NOT NULL, unique |
| description | text | |
| category | text | NOT NULL |
| preview_url | text | |
| demo_url | text | |
| price_paise | integer | DEFAULT 0 |
| status | text | DEFAULT 'draft' |
| tech_stack | text[] | DEFAULT '{}' |
| features | text[] | DEFAULT '{}' |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| workspace_id | uuid | ADDED by 20261201000001, REFERENCES public.workspaces(id) |

- **created_by column:** NO — no creator column exists
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** NO — no creator column exists at all
- **Other ownership evidence:** No ownership-related columns exist on this table

**Classification:** UNSUPPORTED — no created_by or author column exists. No way to determine ownership from existing data. All existing rows have workspace_id = NULL and require manual assignment.

---

### 2.6 invoices

**Migration:** `20261127000006_invoices.sql` + `20261201000001_add_workspace_id_to_tables.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| invoice_number | text | NOT NULL, unique |
| client_id | uuid | REFERENCES public.clients(id) ON DELETE SET NULL |
| status | text | DEFAULT 'draft' |
| items | jsonb | NOT NULL, default '[]' |
| subtotal_paise | integer | NOT NULL, default 0 |
| tax_paise | integer | NOT NULL, default 0 |
| total_paise | integer | NOT NULL, default 0 |
| due_date | date | |
| paid_at | timestamptz | |
| notes | text | |
| created_by | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |
| workspace_id | uuid | ADDED by 20261201000001, REFERENCES public.workspaces(id) |

- **created_by column:** YES — references public.profiles(id)
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** PARTIALLY — created_by → profiles.id → workspace_members.workspace_id. Same ambiguity for multi-workspace users.
- **Other ownership evidence:** client_id references public.clients(id), which has created_by → profiles → workspace_members.workspace_id. Indirect ownership through client relationship.

**Classification:** PARTIALLY SUPPORTED — created_by → profiles → workspace_members provides a path, and client_id provides an alternative path. Both are ambiguous for multi-workspace users. Backfill not performed; all existing rows have workspace_id = NULL.

---

## 3. Ownership Strategy Classification Summary

| Table | created_by/author Column | workspace_id Column | Ownership Strategy | Classification |
|-------|-------------------------|---------------------|-------------------|----------------|
| profiles | NO | NO | N/A — profiles are global | UNSUPPORTED |
| clients | YES (created_by → profiles.id) | YES | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| blog_posts | YES (author_id → profiles.id) | YES | author_id → profiles → workspace_members | PARTIALLY SUPPORTED |
| support_tickets | NO | YES | client_id → clients.created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| project_templates | NO | YES | None — no creator column | UNSUPPORTED |
| invoices | YES (created_by → profiles.id) | YES | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |

---

## 4. RLS Policy Impact of NULL workspace_id

Migration `20261201000002_platform_rls_policies.sql` (and the correction migration `20261204000002_platform_app_settings_rls_correction.sql`) enforce workspace-scoped RLS on `app_settings` with `workspace_id IS NOT NULL` requirements. Similarly, workspace-scoped RLS on other tables requires `workspace_id IS NOT NULL`.

**Records with NULL workspace_id are inaccessible via workspace-scoped RLS policies.** They remain in the database but cannot be read or written by workspace members through RLS-enforced queries.

---

## 5. Safe Manual Reconciliation Procedure

**Do NOT perform automated backfills.** The following procedure should be followed:

### Step 1: Audit existing NULL workspace_id records

```sql
-- Count NULL workspace_id records per table
SELECT 'clients' as table_name, count(*) FROM public.clients WHERE workspace_id IS NULL
UNION ALL
SELECT 'blog_posts', count(*) FROM public.blog_posts WHERE workspace_id IS NULL
UNION ALL
SELECT 'support_tickets', count(*) FROM public.support_tickets WHERE workspace_id IS NULL
UNION ALL
SELECT 'project_templates', count(*) FROM public.project_templates WHERE workspace_id IS NULL
UNION ALL
SELECT 'invoices', count(*) FROM public.invoices WHERE workspace_id IS NULL;
```

### Step 2: Identify ownership evidence per record

For each NULL workspace_id record, examine:
- `created_by` → `profiles.id` → `workspace_members.workspace_id` (for clients, blog_posts, invoices)
- `assigned_to` → `profiles.id` → `workspace_members.workspace_id` (for support_tickets, NOT creator evidence)
- `client_id` → `clients.created_by` → `profiles.id` → `workspace_members.workspace_id` (for support_tickets, invoices, indirect)

### Step 3: Resolve multi-workspace ambiguity

If `created_by` → profiles belongs to multiple workspace_members rows, the record cannot be auto-assigned. Manual review is required.

### Step 4: Assign workspace_id individually

```sql
UPDATE public.clients
SET workspace_id = 'verified-workspace-uuid'
WHERE id = 'specific-client-uuid'
  AND workspace_id IS NULL;
```

### Step 5: Verify RLS accessibility

Query the record as the appropriate workspace member to confirm RLS allows access.

### Step 6: Document all assignments

Maintain a mapping of record ID → assigned workspace_id for audit purposes.

---

## 6. Conclusion

- **5 of 6 platform tables** have `workspace_id` columns (all except profiles)
- **3 of 5 workspace-owned tables** have `created_by` or `author_id` columns (clients, blog_posts, invoices)
- **2 tables** have no creator column at all (support_tickets, project_templates)
- **All 5 workspace-owned tables** have `workspace_id = NULL` for existing records — no backfill was performed
- **No ownership mappings have been invented or backfilled** under this audit

**Database-level verification:** NOT performed (no database access permitted).
