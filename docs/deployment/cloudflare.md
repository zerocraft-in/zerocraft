# Cloudflare Workers and R2

## Workspace

All Zerocraft resources belong to the `Zerocraft Studio` Cloudflare account:

- Account ID: `427c28a0f6fcd6e2f1d08e2027e351b8`
- R2 bucket: `zerocraft-media`
- Public CDN Worker: `zerocraft-public-cdn`
- Public media host: `https://cdn.zerocraft.in`

## GitHub Actions secret

Add the deployment credential in GitHub, not in the repository and not as a
`NEXT_PUBLIC_*` variable:

1. Open `zerocraft-in/zerocraft` on GitHub.
2. Go to **Settings → Secrets and variables → Actions**.
3. Add a repository secret named `CLOUDFLARE_API_TOKEN`.
4. Create the token in Cloudflare with the narrowest scope that permits Worker
   deployment for account `427c28a0f6fcd6e2f1d08e2027e351b8` and R2 access for
   `zerocraft-media`.
5. Add repository variable `CLOUDFLARE_ACCOUNT_ID` with the account ID above.

Never commit the token, put it in `.env.example`, or expose it to a browser.

## Deployment and smoke test

The `Deploy` workflow deploys `workers/public-cdn` only after the repository is
updated on `main`. It then verifies a known CDN asset returns successfully and
that a missing object returns `404`.

Required object prefixes:

- `fonts/`
- `catalog/`
- `products/<sku>/`

The R2 bucket is public only through the configured CDN/custom domain. Worker
requests remain `GET`-only and return immutable cache headers for versioned
assets.
