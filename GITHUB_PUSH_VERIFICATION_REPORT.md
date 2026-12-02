# GitHub Push Verification Report

Date: 2026-12-02 (Asia/Calcutta)

## Repository verification

- Repository: `zerocraft-in/zerocraft`
- Visibility: Public
- Default branch: `main`
- Local and remote `main`: `6ec489e447de1461d5c9ae4f9246229520736f6b`
- GitHub repository permissions reported admin/maintain/push for the connected account.

## Actions verification

The first push triggered CI and Deploy, both failing during pnpm setup because the workflows specified pnpm 12 while `package.json` specified `pnpm@12.21.0`. The workflows were corrected and pushed in commit `6ec489e`.

The corrected runs verified pnpm installation, frozen-lockfile installation, and TypeScript successfully. The corrected CI run still fails because `apps/store` and `apps/web` invoke interactive `next lint` configuration. The corrected Deploy run has a successful Web deployment job, but the Cloudflare Worker job is blocked because `CLOUDFLARE_API_TOKEN` is unset in GitHub Actions.

- Corrected CI run: https://github.com/zerocraft-in/zerocraft/actions/runs/46889450863
- Corrected Deploy run: https://github.com/zerocraft-in/zerocraft/actions/runs/46889450715

No GitHub secret values were read, printed, or changed.
