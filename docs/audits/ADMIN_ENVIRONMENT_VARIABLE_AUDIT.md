# Admin Environment Variable Audit

Date: 2026-12-02 (Asia/Calcutta)

## Inventory from `apps/admin/.env.example`

| Variable | Classification | Production status |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Platform URL | **BLOCKED** — example URL does not match the verified Platform project ref |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Platform public key | **BLOCKED** — verified value unavailable |
| `SUPABASE_SERVICE_ROLE_KEY` | Platform secret | **BLOCKED** — secret unavailable; never copied |
| `ANTHROPIC_API_KEY` | External secret | **BLOCKED** — secret unavailable; never copied |
| `NEXT_PUBLIC_SITE_URL` | Public config | **NOT TESTED** — not configured in Vercel |
| `NEXT_PUBLIC_WEB_URL` | Public config | **NOT TESTED** — not configured in Vercel |
| `NEXT_PUBLIC_STORE_URL` | Public config | **NOT TESTED** — not configured in Vercel |

Vercel's Admin Environment Variables page showed no project variables configured. No values were entered, printed, copied from Studio/Store, or included in reports. The Cloudflare token is a GitHub Worker-deployment concern, not an Admin runtime requirement; no token was created or stored.

## Safety decision

Production deployment is **BLOCKED** until the correct Platform project identity and required secret values are supplied through an approved secret source. No Supabase configuration or database data was changed.
