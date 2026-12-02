# Environment Variables

## apps/web (.env.local)
| Variable | Description |
|----------|-------------|
| NEXT_PUBLIC_SITE_URL | https://zerocraft.in |
| RESEND_API_KEY | Email for contact form |

## apps/admin (.env.local)
| Variable | Description |
|----------|-------------|
| NEXT_PUBLIC_SUPABASE_URL | Platform DB URL (Tokyo) |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Platform DB anon key |
| SUPABASE_SERVICE_ROLE_KEY | Platform DB service key (server only) |
| ANTHROPIC_API_KEY | Claude AI API key |

## apps/store (.env.local)
| Variable | Description |
|----------|-------------|
| NEXT_PUBLIC_SUPABASE_URL | Platform DB URL (auth) |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Platform DB anon key |
| COMMERCE_SUPABASE_URL | Commerce DB URL (Seoul) |
| COMMERCE_SUPABASE_ANON_KEY | Commerce DB anon key |
| COMMERCE_SUPABASE_SERVICE_ROLE_KEY | Commerce service key (server only) |
| ANTHROPIC_API_KEY | Claude AI API key |
| RAZORPAY_KEY_ID | Razorpay key ID |
| RAZORPAY_KEY_SECRET | Razorpay secret (server only) |
| NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY | Stripe public key |
| STRIPE_SECRET_KEY | Stripe secret (server only) |

## Security Rules
1. NEVER commit .env.local files
2. Service role keys = server-side only (never NEXT_PUBLIC_)
3. Keep Platform and Commerce credentials separate
4. Rotate keys immediately if accidentally exposed
