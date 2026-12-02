# Admin Documentation Example

> Use this as the structure for a current Admin audit or readiness document. Replace every placeholder before publishing.

**Owner:** `<team or person>`  
**Reviewed:** `YYYY-MM-DD`  
**Scope:** `<feature, phase, or release>`  
**Decision:** `PASS | FAIL | BLOCKED | NOT TESTED`

## Executive summary

State the decision in one sentence. Name the evidence used and identify any release-impacting uncertainty.

## Verification matrix

| Check | Status | Evidence | Remaining action |
|---|---|---|---|
| `<check name>` | `PASS` | `<command, file, or dashboard evidence>` | `—` |
| `<check name>` | `BLOCKED` | `<specific missing evidence>` | `<exact next action>` |
| `<check name>` | `NOT TESTED` | `<why it was not run>` | `<safe test plan>` |

## Changes

- `<change or observation>`
- `<change or observation>`

## Safety statement

Record whether databases, migrations, DNS, production environments, customer data, or secrets were changed. Do not include secret values.

## References

- [Related phase document](../phases/<phase>/<filename>.md)
- [Related release document](../releases/<version>/<filename>.md)
