# ZEROCRAFT ADMIN — PHASE 18.1 MASTER OWNERSHIP APPROVAL REGISTER

## Executive Summary

This register lists every database record requiring manual ownership review before staging validation. No record data has been populated — all fields are empty and require manual review by an authorized operator. No ownership mappings have been invented or backfilled.

## 1. Platform Tables Requiring Manual Ownership Assignment

### 1.1 clients

| Database | Table | Record ID | Current workspace_id | Proposed workspace | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|---------------------|-------------------|----------|------------|----------|-----------------|----------------------|
| Platform | clients | | NULL | | | | | PENDING | |
| Platform | clients | | NULL | | | | | | |
| Platform | clients | | NULL | | | | | | |

### 1.2 blog_posts

| Database | Table | Record ID | Current workspace_id | Proposed workspace | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|---------------------|-------------------|----------|------------|----------|-----------------|----------------------|
| Platform | blog_posts | | NULL | | | | | PENDING | |
| Platform | blog_posts | | NULL | | | | | | |

### 1.3 support_tickets

| Database | Table | Record ID | Current workspace_id | Proposed workspace | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|---------------------|-------------------|----------|------------|----------|-----------------|----------------------|
| Platform | support_tickets | | NULL | | | | | PENDING | |
| Platform | support_tickets | | NULL | | | | | | |

### 1.4 project_templates

| Database | Table | Record ID | Current workspace_id | Proposed workspace | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|---------------------|-------------------|----------|------------|----------|-----------------|----------------------|
| Platform | project_templates | | NULL | | | | | PENDING | |
| Platform | project_templates | | NULL | | | | | | |

### 1.5 invoices

| Database | Table | Record ID | Current workspace_id | Proposed workspace | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|---------------------|-------------------|----------|------------|----------|-----------------|----------------------|
| Platform | invoices | | NULL | | | | | PENDING | |
| Platform | invoices | | NULL | | | | | | |

---

## 2. Commerce Tables Requiring Manual Ownership Assignment

### 2.1 products

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | products | | Default store | | | | | PENDING | |
| Commerce | products | | Default store | | | | | | |

### 2.2 orders

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | orders | | Default store | | | | | PENDING | |
| Commerce | orders | | Default store | | | | | | |

### 2.3 store_customers

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | store_customers | | Default store | | | | | PENDING | |
| Commerce | store_customers | | Default store | | | | | | |

### 2.4 warehouses

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | warehouses | | Default store | | | | | PENDING | |
| Commerce | warehouses | | Default store | | | | | | |

### 2.5 store_members

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | store_members | | Default store | | | | | PENDING | |
| Commerce | store_members | | Default store | | | | | | |

### 2.6 inventory_movements

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | inventory_movements | | Default store | | | | | PENDING | |
| Commerce | inventory_movements | | Default store | | | | | | |

### 2.7 payments

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | payments | | Default store | | | | | PENDING | |
| Commerce | payments | | Default store | | | | | | |

### 2.8 commerce app_settings

| Database | Table | Record ID | Current store_id | Proposed store | Evidence | Confidence | Reviewer | Approval Status | Assignment Audit Ref |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|----------------------|
| Commerce | app_settings | | NULL | | | | | PENDING | |
| Commerce | app_settings | | NULL | | | | | | |

---

## 3. Approval Status Summary

| Table | Records Requiring Review | Decisions Made | Decisions Pending |
|-------|-------------------------|----------------|-------------------|
| Platform — clients | All NULL workspace_id rows | 0 | All |
| Platform — blog_posts | All NULL workspace_id rows | 0 | All |
| Platform — support_tickets | All NULL workspace_id rows | 0 | All |
| Platform — project_templates | All NULL workspace_id rows | 0 | All |
| Platform — invoices | All NULL workspace_id rows | 0 | All |
| Commerce — products | All rows | 0 | All |
| Commerce — orders | All rows | 0 | All |
| Commerce — store_customers | All rows | 0 | All |
| Commerce — warehouses | All rows | 0 | All |
| Commerce — store_members | All rows | 0 | All |
| Commerce — inventory_movements | All rows | 0 | All |
| Commerce — payments | All rows | 0 | All |
| Commerce — app_settings | All NULL store_id rows | 0 | All |

**Status:** BLOCKED — All ownership decisions require manual review. No approvals have been granted.

---

## 4. Reviewer Workflow

1. **Assign reviewer** — Assign a reviewer to each record or batch of records
2. **Review evidence** — Reviewer examines `created_by`, `author_id`, `client_id`, or other ownership evidence
3. **Determine confidence** — High (direct creator), Medium (indirect relationship), Low (no evidence)
4. **Approve or reject** — Reviewer approves or rejects the proposed ownership assignment
5. **Assign workspace_id/store_id** — Apply the assignment via SQL UPDATE
6. **Create audit log entry** — Record the assignment in the audit log
7. **Update this register** — Mark the approval status

---

## 6. Template Usage Notes

- **Do not populate with invented record data** — This register is empty and must be populated during manual review
- **Each record requires individual review** — Automated assignment using `LIMIT 1` is not acceptable for multi-workspace users
- **All assignments require explicit approval** — No assignment should be made without reviewer sign-off
- **Maintain audit trail** — Every assignment must have a corresponding audit log entry
