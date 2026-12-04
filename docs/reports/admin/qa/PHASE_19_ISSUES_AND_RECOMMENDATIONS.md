# ZeroCraft Admin — Phase 19 Issues and Recommendations

## Confirmed live issue

### P1 — Studio dashboard intermittently renders blank main content

- Route: `https://admin.zerocraft.in/studio/dashboard`
- Result: FAIL
- Evidence: after navigation, the page title, rail, and `Studio / Overview` breadcrumb remained, but the dashboard greeting, metrics, and AI card were absent from both the accessibility tree and screenshot. The same session initially exposed the dashboard content, so the behavior appears intermittent rather than a deterministic 404.
- Impact: core Studio overview is not reliably usable.
- Required action: reproduce with a clean production session, capture sanitized browser console/network errors, and fix the rendering/hydration or Platform data-loading failure. Add a production-like regression test that asserts the greeting and four metric cards are present.

## Product gaps observed

### P1 — CRUD modules are currently scaffold/empty-state screens

Products, Orders, Customers, Inventory, Clients, Invoices, Team, Templates, and several settings pages rendered as static empty-state or shell screens. No production forms were submitted under the safety rules, so the actual write paths are NOT EXECUTED.
Required action: implement and validate read/detail/create/update/delete flows in an isolated staging workspace before enabling production operations.

### P2 — AI Daily Brief remains in an initializing state

The Studio dashboard initially displayed `AI Daily Brief — AI assistant initializing...`. Anthropic integration is deferred/optional, but the UI should show a deliberate disabled/deferred state or a clear retry/error state rather than an indefinite initialization message.
Required action: add an explicit feature flag/status and timeout fallback.

### P2 — Empty-state and loading/error coverage needs completion

The shell has `loading.tsx` implementations that return `null`, and several route-level error components are also empty.
Required action: add accessible loading skeletons, actionable error states, retry controls, and empty-state telemetry for each module.

## Security and release blockers

1. RLS and cross-tenant isolation remain NOT VERIFIED; execute the prepared staging tests with non-privileged sessions.
2. Ownership approval remains BLOCKED for unresolved platform and Commerce records; complete manual review before backfill or production claims.
3. Backup/restore evidence remains pending; complete a staging restore drill and retain timestamps/scope/operator evidence.
4. Owner/manager/staff role matrix was NOT VERIFIED; test route visibility and server-side denial for each role.
5. CRUD, payment, inventory, notification, webhook, and email side effects were NOT EXECUTED in production by design.

## Recommended next features

- Add a read-only QA/demo workspace with seeded synthetic records and a visible environment banner.
- Add automated route smoke tests plus Playwright tests for empty, populated, loading, error, and permission-denied states.
- Add server-side audit-log correlation IDs for every privileged mutation.
- Add an explicit production safety mode that disables payment/refund, inventory, email, webhook, and destructive actions unless an approved operator flag is present.
- Add monitoring for Supabase query failures, hydration errors, slow route loads, and dashboard blank states.

