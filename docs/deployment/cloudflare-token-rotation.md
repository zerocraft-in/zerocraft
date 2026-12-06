# Cloudflare token rotation

The GitHub Actions secret `CLOUDFLARE_API_TOKEN` is scoped to the Zerocraft Studio account with Workers Scripts Edit and Workers R2 Storage Edit. It must never be committed, placed in `.env`, or exposed to a browser.

## Rotation procedure

1. In Cloudflare **Zerocraft Studio**, create a replacement API token with the same two account-scoped permissions and a one-year expiry.
2. Update GitHub **Settings → Secrets and variables → Actions → `CLOUDFLARE_API_TOKEN`**.
3. Run the `Deploy` workflow and `Production Monitor` workflow manually.
4. Confirm the Worker deployment, CDN asset `200`, missing-object `404`, and `nosniff` header checks pass.
5. Revoke the previous token only after the new workflow has passed.
6. Update the repository variable `CLOUDFLARE_TOKEN_EXPIRES_AT` with the new UTC expiry date.

The reminder workflow runs monthly and fails within 30 days of expiry so GitHub notifications surface the rotation requirement.
