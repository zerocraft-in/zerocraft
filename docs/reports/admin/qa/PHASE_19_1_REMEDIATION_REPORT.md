# ZeroCraft Admin — Phase 19.1 Remediation Report

## Decision

**FIX VERIFIED LOCALLY**

The confirmed local failure path is remediated and validated by TypeScript, ESLint, 122 Vitest tests, and a successful production build. Production deployment remains intentionally blocked pending the existing Phase 19 security and data-readiness blockers.

## Exact code changes

### `apps/admin/app/(shell)/studio/dashboard/page.tsx`

- Keeps the Platform-only client and existing session dependency.
- Redirects to `/login` when the page-level session check has no user.
- Replaces fail-fast `Promise.all()` handling with `Promise.allSettled()`.
- Converts rejected queries and Supabase error results into an explicit dashboard error state.
- Keeps the four metric cards visible with safe fallback values instead of returning blank content.
- Preserves zero-valued empty data as valid output (`0`, `₹0`).
- Changes the AI panel from indefinite `initializing...` copy to an explicit deferred/optional state.

### `apps/admin/lib/dashboard/studio-dashboard.ts`

- Extracts pure dashboard metric calculation and query-result normalization.
- Adds testable authentication-state, empty-data, and failure-state logic.

### `apps/admin/app/(shell)/loading.tsx`

- Replaces `null` with an accessible loading state using `role="status"` and `aria-busy`.

### `apps/admin/app/(shell)/error.tsx`

- Replaces `null` with a meaningful alert and retry button.
- Does not expose internal exception details or weaken session enforcement.

### `apps/admin/styles/components.css`

- Adds styles for dashboard metric errors, shell loading, and shell retry states.

### `apps/admin/tests/unit/studio-dashboard.test.ts`

- Adds six regression tests for successful metrics, empty data, rejected queries, Supabase error results, auth-state distinction, and visible loading/error copy contracts.

## Before / after

| Scenario | Before | After |
|---|---|---|
| Successful Platform queries | Dashboard rendered | Dashboard renders with four metrics |
| Empty Platform data | Usually rendered zeroes, but no explicit model test | Explicit zero-value regression test |
| One query rejects | `Promise.all()` could abort render; shell error boundary returned `null` | Remaining page renders with visible alert and fallback metric |
| Platform client initialization fails | Render could disappear behind `null` boundary | Visible dashboard error state with retry guidance |
| Route loading | `loading.tsx` returned `null` | Accessible “Loading workspace…” state |
| Shell segment error | `error.tsx` returned `null` | “Page unavailable” alert with “Try again” |
| Unauthenticated dashboard access | Relied on shell layout only | Shell plus page-level redirect to `/login` |

## Safety

- No production database writes.
- No migrations or ownership backfills.
- No RLS changes.
- No production environment-variable changes.
- No deployment or live CRUD testing.
- Platform and Commerce clients remain separate.
