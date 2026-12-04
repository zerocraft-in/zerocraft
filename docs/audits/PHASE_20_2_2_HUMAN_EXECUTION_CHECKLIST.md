# ZeroCraft Admin — Phase 20.2.2 Human Execution Checklist

## Scope and safety gate

This checklist is for an authorized human database operator. Codex must not connect to Supabase or execute the queries. The approved query package is [PHASE_20_2_1_READ_ONLY_EVIDENCE_QUERIES.md](PHASE_20_2_1_READ_ONLY_EVIDENCE_QUERIES.md).

Before starting, confirm:

- [ ] This is evidence collection only; no remediation is authorized.
- [ ] No credentials, API keys, service-role keys, passwords, tokens, cookies, or personal data will be copied into the evidence or chat.
- [ ] Only the approved SELECT-only query blocks will be reviewed and run.
- [ ] No RPC, stored function, migration, transaction write, INSERT, UPDATE, DELETE, ALTER, DROP, CREATE, TRUNCATE, backup, or restore will be performed.
- [ ] Platform and Commerce will be handled in separate Supabase projects and separate evidence sections.

## A. Confirm the Platform project

1. Open the approved Supabase project inventory manually.
2. Open the project identified as the Platform project. Do not rely on a project name alone; visually confirm the approved non-secret project reference and environment label.
3. Record only the non-secret project reference, environment label, operator, and timestamp in the results template.
4. Open a temporary SQL Editor tab. Do not save or share secrets or query output containing personal data.
5. Review the Platform section of the approved query file in full. If a table or column is absent, stop that block and record `BLOCKED — SCHEMA INFORMATION MISSING`; do not guess substitutions.

## B. Run Platform evidence blocks

Run one reviewed block at a time and preserve the query ID in the results template. Record aggregate counts, boolean consistency results, status, sanitized notes, and whether a human ownership decision remains.

- [ ] `P-SCHEMA-01` — Platform schema/RLS inventory.
- [ ] `P-OWN-01` — NULL `workspace_id` counts.
- [ ] `P-MEM-01` — workspace and membership relationships.
- [ ] `P-CREATOR-01` — creator/author/assignment evidence. Do not treat `assigned_to` as creator evidence.
- [ ] `P-PARENT-01` — parent/workspace consistency.
- [ ] `P-TEMPLATE-01` — project-template ambiguity summary.

For every block, record errors exactly enough to identify the missing table, column, permission, or query issue, but do not copy row contents or personal data. Do not make ownership assignments from counts, slugs, creator fields, or indirect relationships.

## C. Confirm the Commerce project separately

1. Close or clearly separate the Platform SQL Editor context.
2. Open the separately approved Commerce Supabase project and confirm its approved non-secret project reference and environment label.
3. Record the identity confirmation independently from Platform. Never assume the projects are the same or infer staging/production status from a name.
4. Open a new temporary SQL Editor tab and review the Commerce section in full.
5. If schema or access differs from the approved script, stop the affected block and record `BLOCKED — SCHEMA INFORMATION MISSING` or the appropriate access status.

## D. Run Commerce evidence blocks

- [ ] `C-SCHEMA-01` — Commerce schema/RLS inventory.
- [ ] `C-OWN-01` — NULL `store_id` counts.
- [ ] `C-STORE-01` — store/default assignment summary.
- [ ] `C-MEM-01` — store membership relationships.
- [ ] `C-ORDER-01` — order/order-item/customer consistency.
- [ ] `C-PAYMENT-01` — payment/order consistency.
- [ ] `C-INVENTORY-01` — inventory movement product/warehouse consistency.
- [ ] `C-UNIQUE-01` — scoped uniqueness/default-warehouse evidence.

Record only aggregate results and sanitized schema/query errors. Do not copy customer, order, payment, product, address, or authentication data. Do not infer store ownership from default assignments or parent relationships without direct evidence and an explicit human decision.

## E. Backup and restore readiness (separate review)

Review the approved backup/restore readiness documents manually. Record, separately for Platform and Commerce:

- [ ] Latest backup timestamp and retention.
- [ ] PITR/recovery window, if applicable.
- [ ] Schema/data and Auth/Storage coverage.
- [ ] Restore capability and permissions.
- [ ] Last restore-test timestamp and isolated restore-test environment.
- [ ] Approved RPO/RTO and responsible operator.

Do not create a backup, restore data, or change retention during this phase.

## F. Final evidence review and stop conditions

- [ ] Every approved query ID has a result, an explicit `NOT VERIFIED`, or a documented error/blocker.
- [ ] Platform and Commerce results are not mixed.
- [ ] No counts or ownership assignments were fabricated.
- [ ] Missing tables, columns, policies, or access are documented as evidence gaps.
- [ ] Human ownership decisions remain unresolved unless explicitly confirmed by the authorized operator.
- [ ] The sanitization checklist is complete.

Stop immediately and classify the collection as `BLOCKED — PROJECT IDENTITY / SCHEMA / ACCESS ISSUE` if project identity cannot be confirmed, the expected schema cannot be reconciled safely, or access is insufficient. Do not adapt queries into writes or continue against the wrong project.
