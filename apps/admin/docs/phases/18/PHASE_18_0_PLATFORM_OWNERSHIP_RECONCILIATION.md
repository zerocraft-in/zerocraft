# ZEROCRAFT ADMIN — PHASE 18.0 PLATFORM OWNERSHIP RECONCILIATION

## 1. Table Inventory and Ownership Evidence

Migration `20261201000001_add_workspace_id_to_tables.sql` added `workspace_id` columns to 5 platform tables. No backfill was performed — all existing rows have `workspace_id = NULL`.

### Table-by-Table Ownership Analysis

| Table | workspace_id Column | created_by/author Column | Creator Identity | Classification |
|-------|---------------------|-------------------------|------------------|----------------|
| profiles | NO | NO (id IS PK) | N/A — global table | UNSUPPORTED |
| clients | YES | YES (created_by → profiles.id) | PARTIALLY SUPPORTED | PARTIALLY SUPPORTED |
| blog_posts | YES | YES (author_id → profiles.id) | PARTIALLY SUPPORTED | PARTIALLY SUPPORTED |
| support_tickets | YES | NO | client_id → clients.created_by → profiles → workspace_members | PARTIALLY SUPPORTED |
| project_templates | YES | NO | None — no creator column | UNSUPPORTED |
| invoices | YES | YES (created_by → profiles.id) | PARTIALLY SUPPORTED | PARTIALLY SUPPORTED |

## 2. Detailed Table Analysis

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

- **workspace_id column:** NO — profiles is a global identity table
- **created_by column:** NO — profiles.id IS the primary key
- **Creator identity establishes workspace ownership:** NO — profiles are global, not workspace-scoped
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — profiles is the global reference table. Workspace membership is established through the separate `workspace_members` table (`20261129000002_workspace_members.sql`).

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
| workspace_id | uuid | ADDED by 20261201000001 |

- **created_by column:** YES — references public.profiles(id)
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** PARTIALLY — `created_by → profiles.id → workspace_members.workspace_id`. Ambiguous for users with multiple workspace memberships.
- **Other ownership evidence:** None

**Classification:** PARTIALLY SUPPORTED — creator → profiles → workspace_members provides a path, but ambiguous for multi-workspace users. Backfill not performed; all existing rows have workspace_id = NULL.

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
| workspace_id | uuid | ADDED by 20261201000001 |

- **created_by column:** NO — uses `author_id` instead
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** PARTIALLY — `author_id → profiles.id → workspace_members.workspace_id`. Ambiguous for multi-workspace users.
- **Other ownership evidence:** None

**Classification:** PARTIALLY SUPPORTED — `author_id → profiles → workspace_members` provides a path. Backfill not performed; all existing rows have workspace_id = NULL.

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
| workspace_id | uuid | ADDED by 20261201000001 |

- **created_by column:** NO — no creator column exists
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** NO — no created_by column. `assigned_to` references profiles but identifies the assignee, not the creator.
- **Other ownership evidence:** `client_id → clients.created_by → profiles.id → workspace_members.workspace_id`. Indirect ownership through client relationship.

**Classification:** PARTIALLY SUPPORTED — ownership can be inferred through `client_id → clients.created_by → profiles → workspace_members.workspace_id`. Indirect and ambiguous for multi-workspace users. `assigned_to` is NOT creator evidence. Backfill not performed.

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
| workspace_id | uuid | ADDED by 20261201000001 |

- **created_by column:** NO — no creator column exists
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** NO — no creator column exists
- **Other ownership evidence:** None

**Classification:** UNSUPPORTED — no creator column. All existing rows have workspace_id = NULL and require manual assignment.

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
| workspace_id | uuid | ADDED by 20261201000001 |

- **created_by column:** YES — references public.profiles(id)
- **workspace_id column:** YES — added by migration 20261201000001
- **Creator identity establishes workspace ownership:** PARTIALLY — `created_by → profiles.id → workspace_members.workspace_id`. Same ambiguity for multi-workspace users.
- **Other ownership evidence:** `client_id → clients.created_by → profiles.id → workspace_members.workspace_id`. Indirect ownership through client relationship.

**Classification:** PARTIALLY SUPPORTED — `created_by → profiles → workspace_members` provides a path; `client_id` provides an alternative path. Both ambiguous for multi-workspace users. Backfill not performed.

---

## 3. Ownership Evidence Classification Summary

| Table | Creator Column | workspace_id Column | Classification | Evidence Path |
|-------|---------------|---------------------|----------------|---------------|
| profiles | NO | NO | UNSUPPORTED | N/A — global identity table |
| clients | YES (created_by) | YES | PARTIALLY SUPPORTED | created_by → profiles → workspace_members |
| blog_posts | YES (author_id) | YES | PARTIALLY SUPPORTED | author_id → profiles → workspace_members |
| support_tickets | NO | YES | PARTIALLY SUPPORTED | client_id → clients.created_by → profiles → workspace_members |
| project_templates | NO | YES | UNSUPPORTED | No creator column exists |
| invoices | YES (created_by) | YES | PARTIALLY SUPPORTED | created_by → profiles → workspace_members |

---

## 4. Manual Reconciliation Procedure

**Do NOT perform automated backfills.**

### Step 1: Audit existing NULL workspace_id records

```sql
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

For each NULL workspace_id record:
- `created_by` → `profiles.id` → `workspace_members.workspace_id` (clients, blog_posts, invoices)
- `assigned_to` → `profiles.id` → `workspace_members.workspace_id` (support_tickets — NOT creator evidence)
- `client_id` → `clients.created_by` → `profiles.id` → `workspace_members.workspace_id` (support_tickets, invoices)

### Step 3: Resolve multi-workspace ambiguity

If `created_by` → profiles belongs to multiple `workspace_members` rows, the record cannot be auto-assigned. Manual review required.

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

Maintain mapping of record ID → assigned workspace_id.

---

## 5. Conclusion

- **5 of 6 platform tables** have `workspace_id` columns (all except profiles)
- **3 of 5 workspace-owned tables** have `created_by`/`author_id` columns (clients, blog_posts, invoices)
- **2 tables** have no creator column (support_tickets, project_templates)
- **All 5 workspace-owned tables** have `workspace_id = NULL` for existing records
- **No ownership mappings invented or backfilled**

**Database-level verification:** NOT performed (no database access).
