# ZEROCRAFT ADMIN — PHASE 17.8 PLATFORM OWNERSHIP SCHEMA AUDIT

## Executive Summary

This report documents the ownership schema for all platform tables, based on static inspection of CREATE TABLE and ALTER TABLE migration files. No database access was performed. Actual record ownership remains unknown.

## 1. Table-by-Table Ownership Schema Analysis

### 1.1 profiles

**File:** `infrastructure/platform/supabase/migrations/20261127000001_profiles.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, references auth.users(id) |
| email | text | NOT NULL, unique |
| full_name | text | |
| avatar_url | text | |
| role | text | DEFAULT 'viewer', check constraint |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

- **`created_by` column:** NO
- **`workspace_id` column:** NO (not in original table)
- **Creator identity reliably establishes workspace ownership:** NO — no workspace_id column exists on profiles; profiles are global, not workspace-scoped
- **Other ownership evidence:** No workspace membership column exists on profiles. Workspace membership is tracked separately in `workspace_members` table.

**Classification:** UNSUPPORTED — profiles table has no workspace ownership column. Workspace membership is managed through the separate `workspace_members` table.

### 1.2 clients

**File:** `infrastructure/platform/supabase/migrations/20261127000002_clients.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| name | text | NOT NULL |
| email | text | |
| phone | text | |
| company | text | |
| website | text | |
| notes | text | |
| status | text | DEFAULT 'active' |
| created_by | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

Migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` column:
| Column | Type | Notes |
|--------|------|-------|
| workspace_id | uuid | REFERENCES public.workspaces(id) ON DELETE SET NULL |

- **`created_by` column:** YES — references public.profiles(id)
- **`workspace_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** PARTIALLY — created_by → profiles.id → workspace_members.workspace_id. Requires joining through profiles and workspace_members. If a profile belongs to multiple workspaces, ownership is ambiguous without additional context.
- **Other ownership evidence:** No other ownership columns exist.

**Classification:** PARTIALLY SUPPORTED — created_by → profiles → workspace_members provides a path to workspace ownership, but is ambiguous for users with multiple workspace memberships. Backfill not performed; all existing rows have workspace_id = NULL.

### 1.3 blog_posts

**File:** `infrastructure/platform/supabase/migrations/20261127000003_blog_posts.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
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
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

Migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` column:
| Column | Type | Notes |
|--------|------|-------|
| workspace_id | uuid | REFERENCES public.workspaces(id) ON DELETE SET NULL |

- **`created_by` column:** NO — uses `author_id` instead (references public.profiles(id))
- **`workspace_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** PARTIALLY — author_id → profiles.id → workspace_members.workspace_id. Same ambiguity for multi-workspace users.
- **Other ownership evidence:** No other ownership columns exist.

**Classification:** PARTIALLY SUPPORTED — author_id → profiles → workspace_members provides a path to workspace ownership, but is ambiguous for users with multiple workspace memberships. Backfill not performed; all existing rows have workspace_id = NULL.

### 1.4 support_tickets

**File:** `infrastructure/platform/supabase/migrations/20261127000004_support_tickets.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
| client_id | uuid | REFERENCES public.clients(id) ON DELETE SET NULL |
| subject | text | NOT NULL |
| description | text | |
| priority | text | DEFAULT 'medium' |
| status | text | DEFAULT 'open' |
| assigned_to | uuid | REFERENCES public.profiles(id) ON DELETE SET NULL |
| resolved_at | timestamptz | |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

Migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` column:
| Column | Type | Notes |
|--------|------|-------|
| workspace_id | uuid | REFERENCES public.workspaces(id) ON DELETE SET NULL |

- **`created_by` column:** NO — no created_by column exists
- **`workspace_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** NO — no created_by column exists. assigned_to references profiles but that's the assignee, not the creator.
- **Other ownership evidence:** client_id references public.clients(id), which has created_by → profiles → workspace_members. Indirect ownership through client relationship.

**Classification:** PARTIALLY SUPPORTED — ownership can be inferred through client_id → clients.created_by → profiles → workspace_members.workspace_id, but this is indirect and ambiguous for multi-workspace scenarios. Backfill not performed; all existing rows have workspace_id = NULL.

### 1.5 project_templates

**File:** `infrastructure/platform/supabase/migrations/20261127000005_project_templates.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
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
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

Migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` column:
| Column | Type | Notes |
|--------|------|-------|
| workspace_id | uuid | REFERENCES public.workspaces(id) ON DELETE SET NULL |

- **`created_by` column:** NO — no created_by or author column exists
- **`workspace_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** NO — no creator column exists at all
- **Other ownership evidence:** No ownership-related columns exist on this table.

**Classification:** UNSUPPORTED — no created_by or author column exists. No way to determine ownership from existing data. All existing rows have workspace_id = NULL and require manual assignment.

### 1.6 invoices

**File:** `infrastructure/platform/supabase/migrations/20261127000006_invoices.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, default gen_random_uuid() |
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
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, default now() |

Migration `20261201000001_add_workspace_id_to_tables.sql` adds `workspace_id` column:
| Column | Type | Notes |
|--------|------|-------|
| workspace_id | uuid | REFERENCES public.workspaces(id) ON DELETE SET NULL |

- **`created_by` column:** YES — references public.profiles(id)
- **`workspace_id` column:** YES — added by migration 20261201000001
- **Creator identity reliably establishes workspace ownership:** PARTIALLY — created_by → profiles.id → workspace_members.workspace_id. Same ambiguity for multi-workspace users.
- **Other ownership evidence:** client_id references public.clients(id), which has created_by → profiles → workspace_members.workspace_id. Indirect ownership through client relationship.

**Classification:** PARTIALLY SUPPORTED — created_by → profiles → workspace_members provides a path, and client_id provides an alternative path. Both are ambiguous for multi-workspace users. Backfill not performed; all existing rows have workspace_id = NULL.

---

## 2. Ownership Strategy Classification Summary

| Table | created_by Column | workspace_id Column | Ownership Strategy | Classification |
|-------|-------------------|---------------------|-------------------|----------------|
| profiles | NO | NO | N/A — profiles are global | UNSUPPORTED |
| clients | YES (references profiles.id) | YES (added by migration) | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| blog_posts | YES (author_id → profiles.id) | YES (added by migration) | author_id → profiles → workspace_members | PARTIALLY SUPPORTED |
| support_tickets | NO | YES (added by migration) | client_id → clients.created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| project_templates | NO | YES (added by migration) | None — no creator column | UNSUPPORTED |
| invoices | YES (references profiles.id) | YES (added by migration) | created_by → profiles → workspace_members | PARTIALLY SUPPORTED |

---

## 3. RLS Policy Impact of NULL workspace_id

Migration `20261201000002_platform_rls_policies.sql` (and the correction migration `20261204000002`) enforce workspace-scoped RLS on `app_settings` with `workspace_id IS NOT NULL` requirements. Similarly, workspace-scoped RLS on other tables requires `workspace_id IS NOT NULL`.

**Records with NULL workspace_id are inaccessible via workspace-scoped RLS policies.** They remain in the database but cannot be read or written by workspace members through RLS-enforced queries.

---

## 4. Safe Manual Reconciliation Procedure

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
- `assigned_to` → `profiles.id` → `workspace_members.workspace_id` (for support_tickets, indirect)
- `client_id` → `clients.created_by` → `profiles.id` → `workspace_members.workspace_id` (for support_tickets, invoices, indirect)
- No evidence (for project_templates)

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

## 5. Conclusion

- **5 of 6 platform tables** have `created_by` or equivalent columns that can establish ownership through `profiles → workspace_members`
- **1 table (project_templates)** has no ownership column at all — all records require manual review
- **All 6 tables** have `workspace_id = NULL` for existing records — no backfill was performed
- **No ownership mappings have been invented or backfilled** under this audit

**Database-level verification:** NOT performed (no database access permitted).
