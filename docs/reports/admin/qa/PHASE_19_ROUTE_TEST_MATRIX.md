# ZeroCraft Admin — Phase 19 Route Test Matrix

Tested: 2026-12-02 19:43:20 +05:30
Target: https://admin.zerocraft.in
Authenticated Chrome session: available
Production data mutations: none

## Route results

| Area | Route | Result | Evidence / note |
|---|---|---|---|
| Entry | `/` | PASS | Workspaces page rendered; Studio and Store links visible. |
| Studio | `/studio/dashboard` | FAIL | Title and shell load, but the main dashboard content was intermittently absent; screenshot showed only rail and breadcrumb after navigation. |
| Studio | `/studio` | PASS | Redirected to `/studio/dashboard`. |
| Studio | `/studio/clients` | PASS | Empty-state page rendered. |
| Studio | `/studio/blog` | PASS | Route rendered; no mutation performed. |
| Studio | `/studio/blog/new` | PASS | Editor form rendered; submit intentionally not executed. |
| Studio | `/studio/invoices` | PASS | Route rendered. |
| Studio | `/studio/support` | PASS | Empty-state page rendered. |
| Studio | `/studio/team` | PASS | Empty-state page rendered. |
| Studio | `/studio/templates` | PASS | Route rendered. |
| Store | `/store/dashboard` | PASS | Store overview cards rendered with zero-state metrics. |
| Store | `/store` | PASS | Redirected to `/store/dashboard`. |
| Store | `/store/products` | PASS | Empty-state page and Add product control rendered; submit not executed. |
| Store | `/store/orders` | PASS | Empty-state page rendered. |
| Store | `/store/customers` | PASS | Empty-state page rendered. |
| Store | `/store/inventory` | PASS | Route rendered. |
| Settings | `/settings` | PASS | Redirected to Studio general settings. |
| Settings | `/settings/account` | PASS | Route rendered. |
| Settings | `/settings/notifications` | PASS | Route rendered. |
| Settings | `/settings/security` | PASS | Route rendered. |
| Settings | `/settings/sessions` | PASS | Route rendered. |
| Store settings | `/settings/store/general` | PASS | Route rendered. |
| Store settings | `/settings/store/integrations` | PASS | Route rendered. |
| Store settings | `/settings/store/inventory` | PASS | Route rendered. |
| Store settings | `/settings/store/members` | PASS | Route rendered. |
| Store settings | `/settings/store/payments` | PASS | Route rendered. |
| Store settings | `/settings/store/shipping` | PASS | Route rendered. |
| Store settings | `/settings/store/warehouses` | PASS | Route rendered. |
| Studio settings | `/settings/studio/branding` | PASS | Route rendered. |
| Studio settings | `/settings/studio/general` | PASS | Route rendered. |
| Studio settings | `/settings/studio/integrations` | PASS | Route rendered. |
| Studio settings | `/settings/studio/members` | PASS | Route rendered. |
| Auth | `/forgot-password` | PASS | Public route rendered in authenticated browser. No reset submitted. |
| Access | `/forbidden` | PASS | Forbidden page rendered with clear message. |

## Unauthenticated check

| Check | Result | Evidence |
|---|---|---|
| Isolated request to `/store/products` without the existing session | PASS | Redirected to `/login`; login page rendered. |
| Existing session logout | NOT EXECUTED | Logout was not clicked. |
| Session expiry / invalidation | NOT EXECUTED | Would require changing auth state. |

## Responsive and runtime tooling

| Check | Result | Note |
|---|---|---|
| Desktop visual inspection | PASS | Store dashboard, Products, and Blog editor visually inspected. |
| Tablet viewport | NOT VERIFIED | Connected Chrome surface did not provide a safe viewport override in this run. |
| Mobile viewport | NOT VERIFIED | Connected Chrome surface did not provide a safe viewport override in this run. |
| Console and network error capture | NOT VERIFIED | Connected browser surface did not expose sanitized DevTools logs. |
| Screenshot evidence | PASS | Live screenshots were inspected; no customer data was copied into reports. |

