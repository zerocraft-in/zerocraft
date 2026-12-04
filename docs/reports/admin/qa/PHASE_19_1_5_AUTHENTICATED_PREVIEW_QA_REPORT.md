# ZeroCraft Admin — Phase 19.1.5 Authenticated Preview QA Report

## Final decision

**PREVIEW QA BLOCKED**

Authenticated QA could not be completed in this session. Connected Chrome automation returned `GetCursorPos: Access is denied`, while an unauthenticated read-only request to the protected Preview redirected to authentication. No credentials, cookies, tokens, Deployment Protection settings, or production data were accessed or requested.

### Retry result

A second read-only attempt was made after the operator requested another test. Connected Chrome returned the same `GetCursorPos: Access is denied` error, and the Preview dashboard returned HTTP `302` to authentication without the authorized session. No route result is claimed from this retry.

## Deployment under test

- Preview: `https://zerocraft-admin-kpje894jz-zerocraft-studio.vercel.app`
- Branch: `phase-19-1-4-preview`
- Deployment commit: `878798a`
- Remediation commit: `dde3041d88df0d1ca06821fbee7256f29ec78f17`
- Data safety: Preview remains production-backed and must be treated as read-only.

## Evidence and test matrix

| Check | Status | Evidence / remaining action |
|---|---|---|
| Connected authenticated Chrome available | BLOCKED | Chrome control returned `GetCursorPos: Access is denied`. Retry when the connected browser surface is available. |
| Deployment Protection remains enabled | PASS | Preview redirects unauthenticated access to authentication; no protection setting was changed. |
| `/studio/dashboard` authentication | NOT VERIFIED | Open the Preview in the authorized Vercel-authenticated Chrome session and verify access without changing credentials or protection. |
| `/studio/dashboard` content render | NOT VERIFIED | Requires authenticated Preview access. Confirm the full dashboard renders, not only shell/breadcrumb. |
| `/studio/dashboard` loading UI | NOT VERIFIED | Observe a normal navigation/reload only; do not induce production mutations. |
| `/studio/dashboard` empty state | NOT VERIFIED | Verify only from naturally empty/read-only data or an approved non-production fixture. Do not modify production records. |
| `/studio/dashboard` error fallback | NOT VERIFIED | Do not break production dependencies. Verify only through an existing safe error state or local/test evidence. |
| `/studio/dashboard` retry action | NOT VERIFIED | Requires a safe visible error state; do not submit forms or trigger mutations. |
| `/studio/dashboard` console errors | NOT VERIFIED | Protected route was not reachable in the available session. |
| `/studio/dashboard` network errors | NOT VERIFIED | Protected route was not reachable in the available session. |
| `/store/dashboard` authentication | NOT VERIFIED | Requires authenticated Preview access. |
| `/store/dashboard` content render | NOT VERIFIED | Requires authenticated Preview access. |
| `/store/dashboard` loading UI | NOT VERIFIED | Requires authenticated Preview access. |
| `/store/dashboard` empty state | NOT VERIFIED | Requires safe read-only observation; no production data changes permitted. |
| `/store/dashboard` error fallback/retry | NOT VERIFIED | Requires safe visible error state; no production failure will be induced. |
| `/store/dashboard` console/network errors | NOT VERIFIED | Protected route was not reachable in the available session. |
| Forms and CRUD actions | PASS | No form was submitted and no mutation control was invoked. |
| Database writes/migrations/RLS changes | PASS | None performed. |
| Production promotion | PASS | None performed. |

## Exact manual read-only procedure

An authorized operator should perform these checks in the existing Chrome session:

1. Keep Vercel Deployment Protection enabled and open the Preview URL.
2. Complete the normal authorized Vercel login in Chrome. Do not send passwords, cookies, tokens, or screenshots containing secrets to the agent.
3. Navigate to `/studio/dashboard`. Confirm the URL remains the Preview host, then reload once and wait for the page to settle.
4. Record whether the greeting, four metric cards, AI brief card, loading state, and any meaningful error/retry UI render. A shell or breadcrumb without content is a failure.
5. Open DevTools Console and Network panels. Record only sanitized errors and request paths/statuses; redact query strings, cookies, authorization headers, and response bodies containing customer data.
6. Navigate to `/store/dashboard` and repeat the same read-only observations.
7. Do not click create, save, update, delete, publish, checkout, refund, inventory, customer, role, settings, webhook, email, SMS, or notification controls.
8. Return the observed results for both routes so this report can be updated to a PASS, PASS WITH ISSUES, or FAILED decision.

## Safety confirmation

- No environment variables or Vercel security settings were changed.
- No database connection, write, migration, RLS change, ownership backfill, or CRUD operation was performed.
- No production promotion occurred.
- No credentials, cookies, tokens, API keys, or service-role values were requested or exposed.

## Required unblock action

The human operator must complete the above read-only checks in the authorized Chrome session, or restore connected Chrome automation, and provide sanitized observations. Until both routes are actually inspected with authentication, the final decision remains **PREVIEW QA BLOCKED**.
