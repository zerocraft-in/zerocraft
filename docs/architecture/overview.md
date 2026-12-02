# Zerocraft Architecture Overview

## Applications

| App | Domain | Purpose | Port (dev) |
|-----|--------|---------|------------|
| `apps/web` | zerocraft.in | Brand site & studio | 3000 |
| `apps/admin` | admin.zerocraft.in | Business mgmt + store admin | 3001 |
| `apps/store` | store.zerocraft.in | Zerocraft merchandise store | 3002 |

## Databases

| DB | Region | Ref ID | Used By |
|----|--------|--------|---------|
| Platform (zerocraft) | Tokyo ap-northeast-1 | yabctjohmktiwgqtuwlw | All apps (auth) + admin (business data) |
| Commerce (zerocraft-commerce) | Seoul ap-northeast-2 | lzoardvthlymgzhoyqmv | store (products, orders) + admin (store mgmt) |

## Critical Rule
> Platform DB = Auth + Business data (Zerocraft owned)
> Commerce DB = Store data only (products, orders, customers)
> NEVER mix credentials. NEVER expose service role keys to client.

## AI
- Claude claude-sonnet-4-6 via `@zerocraft/ai` package
- Admin: Daily brief, write assist, reply suggest, invoice draft
- Store: Product description, search assist, recommendations

## Payments
- Razorpay → India (UPI, Card, NetBanking)
- Stripe → International cards
- COD → Cash on delivery
- Cash → Local pickup
