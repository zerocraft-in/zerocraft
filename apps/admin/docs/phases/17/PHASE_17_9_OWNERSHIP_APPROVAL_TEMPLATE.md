# ZEROCRAFT ADMIN — PHASE 17.9 OWNERSHIP APPROVAL TEMPLATE

## Executive Summary

This document provides a record-level ownership reconciliation template for assigning `workspace_id` (platform) and `store_id` (commerce) to existing records that currently have NULL values. No data has been assigned under this audit. All assignments require manual review and explicit approval.

## 1. Template Instructions

| Field | Description | Required? |
|-------|-------------|-----------|
| Database | Platform or Commerce | Yes |
| Table | Table name | Yes |
| Record ID | Primary key value | Yes |
| Current workspace_id/store_id | Current value (usually NULL) | Yes |
| Proposed owner | Target workspace_id or store_id | Yes |
| Evidence | Basis for assignment | Yes |
| Confidence | High/Medium/Low | Yes |
| Reviewer | Person who verified | Yes |
| Approval status | Pending/Approved/Rejected | Yes |
| Assignment audit reference | Link to audit log entry | Yes |

### Evidence Classification

| Evidence Type | Description | Confidence |
|--------------|-------------|------------|
| Direct creator | `created_by`/`author_id` → profiles.id → workspace_members.workspace_id | High |
| Indirect relationship | Via another table's ownership (e.g., client_id → clients.created_by) | Medium |
| Membership-based | auth_user_id → store_members.store_id | Medium |
| No evidence | No ownership column exists | Low — requires manual review |

### Approval Status Values

| Status | Meaning |
|--------|-----------|
| Pending | Awaiting reviewer assignment |
| Approved | Reviewer has verified and approved assignment |
| Rejected | Assignment rejected; record remains NULL |

---

## 2. Platform Ownership Approval Template

### 2.1 clients

| Database | Table | Record ID | Current workspace_id | Proposed owner | Evidence | Confidence | Reviewer | Approval status | Assignment audit reference |
|----------|-------|-----------|---------------------|----------------|----------|------------|----------|-----------------|--------------------------|
| Platform | clients | | NULL | | | | | | |

### 2.2 blog_posts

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

## 3. Commerce Ownership Approval Template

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
2. **Review evidence** — Reviewer examines created_by, author_id, client_id, or other ownership evidence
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
