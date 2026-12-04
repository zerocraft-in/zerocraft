# ZeroCraft Admin — Phase 20.2.2 Evidence Results Template

Complete this template only from human-executed, read-only evidence. Do not enter secrets, credentials, personal data, full identifiers, or raw customer/payment/order content.

## Collection metadata

| Field | Value |
|---|---|
| Operator name/role | Codex-assisted browser session; human authorization present |
| Collection date | 2026-12-02 |
| Collection time Asia/Calcutta | 2026-12-02 evening; exact time not captured |
| Collection time UTC | NOT RECORDED |
| Read-only procedure confirmed | YES |
| Any prohibited operation performed | NO |
| Secrets or personal data exposed | NO |

## Project identity register

| Project | Expected role | Non-secret project reference | Environment label | Confirmed by | Timestamp | Status |
|---|---|---|---|---|---|---|
| Platform | Platform database | `dmykyvgmhvhcjzostsjp` | `main PRODUCTION` | Dashboard identity verified | 2026-12-02 | PASS |
| Commerce | Commerce database | `kaadbsbcvcmcvzgbnjkz` | `main PRODUCTION` | Dashboard identity verified | 2026-12-02 | PASS |

Do not treat a project name, URL, or slug as proof of staging or production identity without the approved operator inventory.

## Platform query results

| Query ID | Approved block | Aggregate result/value | Status | Error/missing schema detail | Sanitized notes | Ownership decision needed |
|---|---|---:|---|---|---|---|
| P-SCHEMA-01 | Schema/RLS inventory | 7 rows; returned tables had `rls_enabled=true`, `rls_forced=false` | BLOCKED | Expected tables `workspaces`, `workspace_members`, `audit_logs`, `notifications`, and `media` were absent from the result | No row-level data collected | Yes |
| P-OWN-01 | NULL workspace ownership counts | NOT AVAILABLE | BLOCKED | `clients.workspace_id` does not exist | No counts inferred | Yes |
| P-MEM-01 | Workspace/membership relationships | NOT AVAILABLE | BLOCKED | Relation `public.workspaces` does not exist | No membership inference | Yes |
| P-CREATOR-01 | Creator/author/assignment evidence | 4 rows; all total/null/missing counts were 0 | PASS | Aggregate-only result | `assigned_to` not treated as creator evidence | No new decision from this block |
| P-PARENT-01 | Parent/workspace consistency | NOT AVAILABLE | BLOCKED | `support_tickets.workspace_id` does not exist | No parent consistency claim | Yes |
| P-TEMPLATE-01 | Project-template ambiguity summary | NOT AVAILABLE | BLOCKED | `project_templates.workspace_id` does not exist | Ownership remains unresolved | Yes |

## Commerce query results

| Query ID | Approved block | Aggregate result/value | Status | Error/missing schema detail | Sanitized notes | Ownership decision needed |
|---|---|---:|---|---|---|---|
| C-SCHEMA-01 | Schema/RLS inventory | 7 rows; returned tables had `rls_enabled=true`, `rls_forced=false` | BLOCKED | Expected tables `stores`, `inventory_movements`, and `payments` were absent from the result | No row-level data collected | Yes |
| C-OWN-01 | NULL store ownership counts | NOT AVAILABLE | BLOCKED | `products.store_id` does not exist | No counts inferred | Yes |
| C-STORE-01 | Store/default assignment summary | NOT AVAILABLE | BLOCKED | Relation `public.stores` does not exist | No default assignment inferred | Yes |
| C-MEM-01 | Store membership relationships | NOT AVAILABLE | BLOCKED | Relation `public.stores` does not exist | No membership inference | Yes |
| C-ORDER-01 | Order/order-item/customer consistency | NOT AVAILABLE | BLOCKED | `orders.store_id` does not exist | No parent consistency claim | Yes |
| C-PAYMENT-01 | Payment/order consistency | NOT AVAILABLE | BLOCKED | Relation `public.payments` does not exist | No payment data collected | Yes |
| C-INVENTORY-01 | Inventory movement consistency | NOT AVAILABLE | BLOCKED | Relation `public.inventory_movements` does not exist | No inventory data collected | Yes |
| C-UNIQUE-01 | Scoped uniqueness/default warehouse | 4 rows; all duplicate/default counts were 0 | PASS | Aggregate-only result | Does not establish tenant ownership | No new decision from this block |

## Schema and access discrepancy log

| Project | Query ID | Missing table/column/policy or access issue | Evidence status | Operator notes | Follow-up owner |
|---|---|---|---|---|---|
| Platform | P-SCHEMA-01 | Missing expected tables: `workspaces`, `workspace_members`, `audit_logs`, `notifications`, `media` | BLOCKED | Do not adapt query; schema reconciliation required | Database operator |
| Platform | P-OWN-01 | Missing `clients.workspace_id` | BLOCKED | Ownership counts unavailable | Database operator |
| Platform | P-MEM-01 | Missing `public.workspaces` | BLOCKED | Membership evidence unavailable | Database operator |
| Platform | P-PARENT-01 | Missing `support_tickets.workspace_id` | BLOCKED | Parent consistency unavailable | Database operator |
| Platform | P-TEMPLATE-01 | Missing `project_templates.workspace_id` | BLOCKED | Template ownership unresolved | Database operator |
| Commerce | C-SCHEMA-01 | Missing expected tables: `stores`, `inventory_movements`, `payments` | BLOCKED | Do not adapt query; schema reconciliation required | Database operator |
| Commerce | C-OWN-01 | Missing `products.store_id` | BLOCKED | Ownership counts unavailable | Database operator |
| Commerce | C-STORE-01 / C-MEM-01 | Missing `public.stores` | BLOCKED | Store and membership evidence unavailable | Database operator |
| Commerce | C-ORDER-01 | Missing `orders.store_id` | BLOCKED | Parent consistency unavailable | Database operator |
| Commerce | C-PAYMENT-01 | Missing `public.payments` | BLOCKED | Payment consistency unavailable | Database operator |
| Commerce | C-INVENTORY-01 | Missing `public.inventory_movements` | BLOCKED | Inventory consistency unavailable | Database operator |

## Backup and restore evidence

| Field | Platform | Commerce |
|---|---|---|
| Latest backup timestamp | Dashboard shows `No backups` | Dashboard shows `No backups` |
| Retention | NOT VERIFIED | NOT VERIFIED |
| PITR/recovery window | NOT VERIFIED | NOT VERIFIED |
| Schema/data coverage | NOT VERIFIED | NOT VERIFIED |
| Auth/Storage coverage | NOT VERIFIED | NOT VERIFIED |
| Restore capability confirmed | NOT VERIFIED | NOT VERIFIED |
| Last restore-test timestamp | NOT VERIFIED | NOT VERIFIED |
| Isolated restore-test environment | NOT VERIFIED | NOT VERIFIED |
| Approved RPO/RTO | NOT VERIFIED | NOT VERIFIED |
| Responsible operator | NOT RECORDED | NOT RECORDED |

No backup or restore was performed during this collection: YES.

## Human ownership confirmations

Do not select an answer without explicit confirmation from the authorized owner. Use the existing Phase 20.2 decision documents for the full question and evidence context.

| Decision ID | Human answer | Evidence/query IDs | Confirmed by | Date/time | Status/notes |
|---|---|---|---|---|---|
| OD-01 NULL Platform `workspace_id` | | | | | CONFIRMED / UNRESOLVED |
| OD-02 NULL Commerce `store_id` | | | | | CONFIRMED / UNRESOLVED |
| OD-03 Default store assignment | | | | | CONFIRMED / UNRESOLVED |
| OD-04 Built-in workspace/store owners | | | | | CONFIRMED / UNRESOLVED |
| OD-05 `project_templates` ownership model | | | | | CONFIRMED / UNRESOLVED |
| OD-06 Published blog visibility | | | | | CONFIRMED / UNRESOLVED |
| OD-07 Active product visibility | | | | | CONFIRMED / UNRESOLVED |
| OD-08 Multi-store membership | | | | | CONFIRMED / UNRESOLVED |
| OD-09 Creator/assignee semantics | | | | | CONFIRMED / UNRESOLVED |
| OD-10 Support-ticket ownership | | | | | CONFIRMED / UNRESOLVED |
| OD-11 Audit/media NULL workspace handling | | | | | CONFIRMED / UNRESOLVED |
| OD-12 Parent-child enforcement | | | | | CONFIRMED / UNRESOLVED |

## Sanitization and safety attestation

- [ ] No passwords, API keys, service-role keys, tokens, cookies, or credentials.
- [ ] No names, emails, phone numbers, addresses, or customer payloads.
- [ ] No payment-provider IDs, raw payment responses, order notes, or message content.
- [ ] No full row identifiers; only aggregate counts or separately redacted references.
- [ ] No ownership was inferred from counts, defaults, `created_by`, or `assigned_to` alone.
- [ ] No write statement, RPC, stored function, migration, backup, or restore was executed.
- [ ] Platform and Commerce evidence remain separate.
