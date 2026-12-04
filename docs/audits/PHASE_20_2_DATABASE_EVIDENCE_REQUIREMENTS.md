# ZeroCraft Admin — Phase 20.2 Database Evidence Requirements

## Status

**BLOCKED — INSUFFICIENT EVIDENCE**

This is a read-only evidence plan. No database connection or SQL execution was performed.

## Minimum evidence package

The authorized database operator must collect evidence separately for Platform and Commerce, sanitize secrets and customer payloads, and preserve query timestamps and project identity without exposing credentials.

### 1. Schema and migration state

- Current table definitions, constraints, indexes, triggers, functions, policies, grants, and RLS enabled state.
- Applied migration history and failed/partial migration status.
- Exact database project identity and environment label from an approved non-secret source.
- No API keys, service-role keys, tokens, cookies, or full customer payloads.

### 2. Platform ownership inventory

Read-only counts and stable IDs for:

- NULL workspace_id in clients, blog_posts, support_tickets, project_templates, invoices, app_settings, audit_logs, notifications, and media.
- Workspace IDs and slugs for every non-NULL workspace_id.
- created_by, author_id, assigned_to, actor_id, uploader_id, and profile existence where relevant.
- Clients/invoices whose client_id points to a record in a different workspace, if such ownership exists.
- Workspace owner_id and workspace_members rows, including role and profile references.
- Duplicate or conflicting ownership evidence.

### 3. Commerce ownership inventory

Read-only counts and stable IDs for:

- NULL store_id in products, orders, store_customers, warehouses, store_members, inventory_movements, payments, and app_settings.
- Rows currently assigned to the default store.
- Stores, owner_id, and store_members membership/role rows.
- Users with more than one intended store relationship, if the schema prevents it.
- Orphaned customer_id, order_id, product_id, warehouse_id, and order_items references.
- Payments where payment.store_id differs from order.store_id.
- Inventory movements where store_id differs from product or warehouse store_id.
- Order items whose product store differs from the parent order store.
- Global duplicate SKU/slug/code values that would conflict with scoped uniqueness.

### 4. RLS evidence

In isolated test identities, capture sanitized PASS/FAIL results for:

- anonymous access
- authenticated non-member
- staff/viewer
- manager/editor/admin
- owner
- cross-workspace and cross-store reads
- cross-tenant insert/update/delete attempts
- forged caller IDs against atomic functions
- customer self-view across two stores

Do not use production CRUD to generate evidence. Use isolated staging fixtures.

### 5. Backup evidence

Record backup provider, timestamp, retention, encryption/restore permissions, object/database coverage, and restore-test result. A screenshot of a dashboard without restore verification is insufficient.

## Evidence acceptance rules

- No invented counts.
- No ownership inferred from slug, email, assigned_to, or default store name.
- Every mapping must cite direct evidence or be quarantined.
- Evidence must be reproducible and timestamped.
- Sensitive values must be redacted.

## Responsible operator

**NOT ASSIGNED.** An authorized database operator must be named before evidence collection begins.
