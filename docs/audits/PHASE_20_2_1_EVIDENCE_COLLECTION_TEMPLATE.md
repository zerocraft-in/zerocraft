# ZeroCraft Admin — Phase 20.2.1 Evidence Collection Template

## Collection metadata

| Field | Value |
|---|---|
| Operator name/role | |
| Collection date | |
| Collection time Asia/Calcutta | |
| Collection time UTC | |
| Project label | Platform / Commerce |
| Non-secret project reference | |
| Environment | |
| Read-only procedure confirmed | YES / NO |
| Backup evidence reviewed | YES / NO |
| Secrets or personal data exposed | YES / NO |

## Query result register

| Query block | Result count/value | Status | Sanitized notes | Ownership decision needed |
|---|---:|---|---|---|
| schema/RLS inventory | | PASS / FAIL / BLOCKED | | |
| NULL ownership counts | | PASS / FAIL / BLOCKED | | |
| workspace/store membership | | PASS / FAIL / BLOCKED | | |
| creator/author/assignment evidence | | PASS / FAIL / UNKNOWN | | |
| default assignment summary | | PASS / FAIL / UNKNOWN | | |
| parent consistency | | PASS / FAIL / UNKNOWN | | |
| payment/order consistency | | PASS / FAIL / UNKNOWN | | |
| inventory consistency | | PASS / FAIL / UNKNOWN | | |
| scoped uniqueness/default warehouse | | PASS / FAIL / UNKNOWN | | |

## Ownership confirmation register

Do not mark a choice confirmed without an authorized human decision.

| Decision ID | Human answer | Evidence reference | Confirmed by | Date | Notes |
|---|---|---|---|---|---|
| OD-01 NULL Platform workspace_id | A / B / C / unresolved | | | | |
| OD-02 NULL Commerce store_id | A / B / C / unresolved | | | |
| OD-03 Default store assignment | approved / rejected / per-table | | | |
| OD-04 Built-in workspace/store owners | | | | | |
| OD-05 project_templates model | global / Studio / per-workspace / unresolved | | | |
| OD-06 Published blog visibility | global / workspace / private / unresolved | | | |
| OD-07 Active product visibility | global / store / projection / unresolved | | | |
| OD-08 Multi-store membership | one store / multiple stores / unresolved | | | |
| OD-09 Creator/assignee semantics | | | | | |
| OD-10 Support ticket ownership | workspace / client / hybrid / unresolved | | | |
| OD-11 Audit/media NULL workspace handling | actor-only / tenant / quarantine / unresolved | | | |
| OD-12 Parent-child enforcement | composite FK / trigger / server-only / unresolved | | | |

## Backup evidence register

| Field | Platform | Commerce |
|---|---|---|
| Latest backup timestamp | | |
| Retention | | |
| PITR/recovery window | | |
| Schema/data coverage | | |
| Auth/storage coverage | | |
| Restore capability confirmed | | |
| Last restore-test timestamp | | |
| Restore-test environment | | |
| RPO approved | | |
| RTO approved | | |
| Responsible operator | | |

## Sanitization checklist

- [ ] No passwords, API keys, service-role keys, tokens, or cookies.
- [ ] No names, emails, addresses, phone numbers, or raw customer payloads.
- [ ] No payment provider IDs, raw responses, order notes, or message content.
- [ ] No full row identifiers shared; use aggregate counts or separately redacted references.
- [ ] No ownership assignment inferred from counts.
- [ ] No SQL writes or function/RPC calls executed.
