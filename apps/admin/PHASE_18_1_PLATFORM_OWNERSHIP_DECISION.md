# ZEROCRAFT ADMIN — PHASE 18.1 PLATFORM OWNERSHIP DECISION

## Executive Summary

This document consolidates all platform ownership decisions for tables with `workspace_id` columns. Every record currently has `workspace_id = NULL` (no backfill was performed by migration `20261201000001_add_workspace_id_to_tables.sql`). Each record requires manual ownership review and explicit human approval before assignment.

## 1. Table-by-Table Ownership Decision Framework

### 1.1 profiles — GLOBAL TABLE (No Decision Required)

| Property | Value |
|----------|-------|
| workspace_id column | NO |
| created_by column | NO |
| Ownership model | Global identity table — profiles are not workspace-scoped |
| Decision required | NO |

**Rationale:** `profiles` is the global identity table referenced by `auth.users(id)`. It is not workspace-scoped and should never have a `workspace_id` column. No ownership decision is required.

---

### 1.2 clients

| Property | Value |
|----------|-------|
| workspace_id column | YES (added by 20261201000001) |
| created_by column | YES (references public.profiles(id)) |
| Current state | All rows have workspace_id = NULL |
| Ownership evidence | created_by → profiles.id → workspace_members.workspace_id |
| Classification | PARTIALLY SUPPORTED |

**Decision required:** For each client record, verify which workspace the `created_by` user belongs to. If the user belongs to multiple workspaces, manual review is required to determine the correct workspace.

**Verification method:**
```sql
SELECT c.id, c.created_by, p.email as creator_email, wm.workspace_id, w.slug as workspace_slug
FROM public.clients c
JOIN public.profiles p ON c.created_by = p.id
LEFT JOIN public.workspace_members wm ON p.id = wm.profile_id
LEFT JOIN public.workspaces w ON wm.workspace_id = w.id
WHERE c.workspace_id IS NULL;
```

---

### 1.3 blog_posts

| Property | Value |
|----------|-------|
| workspace_id column | YES (added by 20261201000001) |
| created_by column | NO — uses author_id |
| Current state | All rows have workspace_id = NULL |
| Ownership evidence | author_id → profiles.id → workspace_members.workspace_id |
| Classification | PARTIALLY SUPPORTED |

**Decision required:** For each blog post, verify which workspace the `author_id` user belongs to. If the author belongs to multiple workspaces, manual review is required.

**Verification method:**
```sql
SELECT bp.id, bp.author_id, p.email as author_email, wm.workspace_id, w.slug as workspace_slug
FROM public.blog_posts bp
JOIN public.profiles p ON bp.author_id = p.id
LEFT JOIN public.workspace_members wm ON p.id = wm.profile_id
LEFT JOIN public.workspaces w ON wm.workspace_id = w.id
WHERE bp.workspace_id IS NULL;
```

---

### 2.4 support_tickets

| Property | Value |
|----------|-------|
| workspace_id column | YES (added by 20261201000001) |
| created_by column | NO — no creator column exists |
| Current state | All rows have workspace_id = NULL |
| Ownership evidence | client_id → clients.created_by → profiles.id → workspace_members.workspace_id |
| Classification | PARTIALLY SUPPORTED |

**Important:** `assigned_to` is NOT creator evidence — it identifies the ticket assignee, not the creator.

**Verification method:**
```sql
SELECT st.id, st.client_id, c.created_by, p.email as client_creator_email
FROM public.support_tickets st
JOIN public.clients c ON st.client_id = c.id
JOIN public.profiles p ON c.created_by = p.id
LEFT JOIN public.workspace_members wm ON p.id = wm.profile_id
LEFT JOIN public.workspaces w ON wm.workspace_id = w.id
WHERE st.workspace_id IS NULL;
```

**Decision required:** For each support ticket, trace ownership through `client_id → clients.created_by → profiles → workspace_members.workspace_id`. If the client's creator belongs to multiple workspaces, manual review is required.

---

### 1.5 project_templates

| Property | Value |
|----------|-------|
| workspace_id column | YES (added by 20261201000001) |
| created_by column | NO — no creator column exists |
| Current state | All rows have workspace_id = NULL |
| Ownership evidence | None |
| Classification | UNSUPPORTED |

**Decision required:** There is no ownership evidence in the source code or schema. Every `project_templates` record requires manual review to determine which workspace it belongs to. No automated assignment is possible.

---

### 1.6 invoices

| Property | Value |
|----------|-------|
| workspace_id column | YES (added by 20261201000001) |
| created_by column | YES (references public.profiles(id)) |
| Current state | All rows have workspace_id = NULL |
| Ownership evidence | created_by → profiles.id → workspace_members.workspace_id |
| Classification | PARTIALLY SUPPORTED |

**Additional evidence:** `client_id → clients.created_by → profiles.id → workspace_members.workspace_id` provides an alternative ownership path.

**Decision required:** For each invoice, verify workspace ownership through `created_by`. If ambiguous (user belongs to multiple workspaces), manual review is required.

---

## 2. Ownership Decision Register (Template — To Be Populated During Manual Review)

| Table | Record ID | Current workspace_id | Proposed workspace | Evidence | Confidence | Reviewer | Approval Status |
|-------|-----------|---------------------|-------------------|----------|------------|----------|---------------|
| clients | | NULL | | | | | |
| blog_posts | | NULL | | | | | |
| support_tickets | | NULL | | | | | |
| project_templates | | NULL | | | | | |
| invoices | | NULL | | | | | |

**Status:** All records are PENDING manual review. No decisions have been made.

---

## 3. Evidence Rules

| Evidence Type | Strength | Description |
|--------------|----------|-------------|
| Direct creator | HIGH | `created_by`/`author_id` → `profiles.id` → `workspace_members.workspace_id` |
| Indirect relationship | MEDIUM | Via another table's ownership (e.g., `client_id → clients.created_by`) |
| No evidence | LOW | No creator column exists (project_templates) |
| Multi-workspace | AMBIGUOUS | Creator belongs to multiple workspaces — manual review required |

---

## 4. Rules That Must Be Followed

1. **No automated backfills** — Every workspace_id assignment requires manual review.
2. **No `LIMIT 1` without `ORDER BY`** — Cannot arbitrarily select one of a user's multiple workspace memberships.
3. **`assigned_to` is not creator evidence** — On support_tickets, `assigned_to` identifies who the ticket is assigned to, not who created it.
4. **profiles is global** — The profiles table is not workspace-scoped and must not receive a workspace_id column.
5. **No invented ownership** — If no evidence exists, the record remains NULL and requires manual review.

---

## 5. Approval Status

| Table | Records Requiring Review | Decisions Made | Decisions Pending |
|-------|-------------------------|----------------|-------------------|
| clients | All NULL workspace_id rows | 0 | All |
| blog_posts | All NULL workspace_id rows | 0 | All |
| support_tickets | All NULL workspace_id rows | 0 | All |
| project_templates | All NULL workspace_id rows | 0 | All |
| invoices | All NULL workspace_id rows | 0 | All |

**Status:** BLOCKED — All ownership decisions require manual review. No approvals have been granted.
