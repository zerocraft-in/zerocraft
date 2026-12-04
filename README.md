# Zerocraft ⚡

> Everything Starts at Zero.

Zerocraft is a digital services platform — brand studio, business management, and merchandise store.

This repository contains the ZeroCraft monorepo. The production admin application is `apps/admin`.

Project documentation is organized under [`docs/`](./docs/README.md). Reports are grouped by area under `docs/reports/` and `docs/audits/`; the repository root is reserved for the README, workspace configuration, and environment templates.

## Apps

| App | Domain | Description |
|-----|--------|-------------|
| `apps/web` | zerocraft.in | Brand site & studio portfolio |
| `apps/admin` | admin.zerocraft.in | Business management + store admin |
| `apps/store` | store.zerocraft.in | Zerocraft merchandise store |

## Packages

| Package | Description |
|---------|-------------|
| `@zerocraft/ui` | Design system — buttons, cards, sidebar, tables |
| `@zerocraft/auth-core` | Auth middleware, session, RBAC |
| `@zerocraft/database` | Supabase client factories (platform + commerce) |
| `@zerocraft/ai` | AI client, prompts, hooks (Claude API) |
| `@zerocraft/utils` | Money (paise/INR), date, slug, validation |
| `@zerocraft/email` | Transactional email (Resend) |
| `@zerocraft/config` | Shared TypeScript + tooling config |

## Tech Stack

- **Framework**: Next.js 15, React 19, TypeScript strict
- **Styling**: Tailwind CSS 4, CVA, shadcn/ui
- **Backend**: Supabase (Postgres, Auth, RLS, Storage)
- **AI**: Anthropic Claude API
- **Payments**: Razorpay (India) + Stripe (International) + COD
- **Edge**: Cloudflare Workers + R2
- **Email**: Resend
- **Monorepo**: pnpm workspace + Turborepo
- **CI/CD**: GitHub Actions

## Development

```bash
corepack enable
pnpm install
pnpm dev
```

Run the admin checks directly:

```bash
cd apps/admin
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Data architecture

The admin application uses two separate Supabase projects:

- **Platform**: authentication, profiles, workspaces, studio data, settings, and audit data.
- **Commerce**: stores, products, orders, customers, inventory, payments, and store settings.

The platform and commerce clients use separate environment variables. Service-role keys are server-only and must never be exposed to browser code or committed to Git.

Required variable names are documented in `.env.example` and `apps/admin/.env.example`; those files contain placeholders only. Copy values into an ignored local environment file through a secure channel.

## Deployment architecture

- Source control: GitHub, `zerocraft-in/zerocraft`, branch `main`
- Admin deployment: Vercel at `admin.zerocraft.in`
- Database: separate Platform and Commerce Supabase projects
- CI: GitHub Actions

Production deployment requires verified database compatibility, recovery evidence, environment configuration, and successful local checks. Migrations are reviewed and applied separately; a deployment does not authorize schema changes.

## Domains

- Brand: https://zerocraft.in
- Admin: https://admin.zerocraft.in
- Store: https://store.zerocraft.in
