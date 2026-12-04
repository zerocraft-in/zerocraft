# ZeroCraft Admin — Phase 20.2.1 Human Execution Guide

## Purpose

This guide is for an authorized database operator. The agent will not connect to Supabase or execute the scripts.

## Before execution

1. Confirm the exact Supabase project identity from the operator's approved project inventory.
2. Open the Platform project only for the Platform section.
3. Open the separate Commerce project only for the Commerce section.
4. Confirm the SQL Editor session is read-only by organizational procedure.
5. Review the script text in full.
6. Do not paste secrets, API keys, service-role keys, passwords, tokens, or customer data into the SQL Editor or chat.
7. Do not combine the script with any write statement, migration, RPC call, or function call.

## Platform versus Commerce separation

Platform evidence must run against the project containing:

- profiles
- workspaces
- workspace_members
- clients
- blog_posts
- support_tickets
- project_templates
- invoices
- Platform app_settings, audit_logs, notifications, and media

Commerce evidence must run against the separate project containing:

- stores
- store_members
- products
- orders
- order_items
- store_customers
- warehouses
- Commerce app_settings
- inventory_movements
- payments

Never run Platform queries against Commerce or Commerce queries against Platform. Record the non-secret project reference and environment label with the results.

## Manual SQL Editor process

1. Open the verified Supabase dashboard manually.
2. Select the correct project and confirm its reference visually.
3. Open SQL Editor.
4. Create a temporary query tab; do not save or share a query containing secrets.
5. Paste one labeled SELECT block at a time.
6. Review the statement for SELECT-only content before running.
7. Execute only the reviewed block.
8. Record counts and boolean consistency results in the evidence template.
9. Redact identifiers and all personal/payment data before exporting or sharing.
10. Do not use the results to backfill, update, delete, or repair records.

## What the operator must not do

- Do not click migration/apply/deploy controls.
- Do not run INSERT, UPDATE, DELETE, ALTER, DROP, TRUNCATE, COPY, or transaction write statements.
- Do not call RPCs or stored functions.
- Do not reveal service-role or API keys.
- Do not paste names, emails, addresses, payment IDs, raw payment responses, order notes, or customer payloads into chat.
- Do not infer ownership from counts, default slugs, email addresses, assigned_to, or created_by alone.

## Result handling

Record:

- UTC and Asia/Calcutta timestamps.
- Platform or Commerce project label.
- Query block name.
- Aggregate counts and PASS/FAIL/UNKNOWN flags.
- Sanitized operator notes.
- Whether a human ownership decision is still required.

If the schema differs from the scripts, stop and mark the block **BLOCKED — SCHEMA INFORMATION MISSING**. Do not guess column names or adapt the query into a write.

## Backup evidence

Review the Supabase project backup/PITR and organization backup controls manually, then record timestamp, retention, recovery window, restore permissions, and last restore-test evidence in the backup readiness document. Do not create or restore a backup during evidence collection.
