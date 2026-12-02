# ZEROCRAFT ADMIN — PHASE 18.0 MANUAL APPROVAL REGISTER

## Executive Summary

This document lists all records requiring manual ownership review before staging validation. No record data has been populated — all fields are empty and require manual review by an authorized operator.

## 1. Platform Tables Requiring Manual Ownership Assignment

### 1.1 clients

| Database | Table | Record ID | Current workspace_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|---------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Platform | clients | | NULL | | | | | | |

### 1.2 blog_posts

| Database | Table | Record ID | Current workspace_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|---------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Platform | blog_posts | | NULL | | | | | | |

### 2.3 support_tickets

| Database | Table | Record ID | Current workspace_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|---------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Platform | support_tickets | | NULL | | | | | | |

### 2.4 project_templates

| Database | Table | Record ID | Current workspace_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|---------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Platform | project_templates | | NULL | | | | | | |

### 2.5 invoices

| Database | Table | Record ID | Current workspace_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|---------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Platform | invoices | | NULL | | | | | | |

---

## 3. Commerce Tables Requiring Manual Ownership Assignment

### 3.1 products

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | products | | Default store | | | | | | |

### 3.2 orders

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | orders | | Default store | | | | | | |

### 3.3 store_customers

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | store_customers | | Default store | | | | | | |

### 3.4 warehouses

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | warehouses | | Default store | | | | | | |

### 3.5 store_members

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | store_members | | Default store | | | | | | |

### 3.6 inventory_movements

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | inventory_movements | | Default store | | | | | | |

### 3.7 payments

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | payments | | Default store | | | | | | |

### 3.8 commerce app_settings

| Database | Table | Record ID | Current store_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|-------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Commerce | app_settings | | NULL | | | | | | |

---

## 4. Assignment Audit Log Reference

When a record's ownership is assigned, an audit log entry should be created:

| Field | Value |
|-------|-------|
| action | `ownership.assignment` |
| targetType | `clients` / `blog_posts` / etc. |
| targetId | Record ID |
| metadata.previous_workspace_id | NULL or previous value |
| metadata.new_workspace_id | Assigned value |
| metadata.evidence | Evidence used |
| metadata.reviewer | Reviewer name |
| metadata.confidence | High/Medium/Low |
| metadata.approved_by | Approver name |
| metadata.approved_at | Timestamp |

---

## 5. Reviewer Workflow

1. **Assign reviewer** — Assign a reviewer to each record or batch of records
2. **Review evidence** — Reviewer examines `created_by`, `author_id`, `client_id`, or other ownership evidence
3. **Determine confidence** — High (direct creator), Medium (indirect relationship), Low (no evidence)
4. **Approve or reject** — Reviewer approves or rejects the proposed ownership assignment
5. **Assign workspace_id/store_id** — Apply the assignment via SQL UPDATE
6. **Create audit log entry** — Record the assignment in the audit log
7. **Update template** — Mark the approval status in this template

---

## 6. Template Usage Notes

- **Do not populate with invented record data** — This template is empty and must be populated during manual review
- **Each record requires individual review** — Automated assignment using `LIMIT 1` is not acceptable for multi-workspace users
- **All assignments require explicit approval** — No assignment should be made without reviewer sign-off
- **Maintain audit trail** — Every assignment must have a corresponding audit log entry
