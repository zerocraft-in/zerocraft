# Inter font CDN

## Application integration

Web and Store load the self-hosted Inter variable fonts through the shared UI theme:

- `https://cdn.zerocraft.in/fonts/inter-variable.ttf`
- `https://cdn.zerocraft.in/fonts/inter-variable-italic.ttf`

The regular and italic files preserve the variable weight range `100 900` and use
`font-display: swap`. The apps no longer depend on `next/font/google`, so builds do
not require a Google Fonts network request.

## Cloudflare configuration

- Account: Zerocraft Studio (`in.zerocraft@gmail.com`)
- Zone: `zerocraft.in`
- R2 bucket: `zerocraft-media`
- Custom domains: `media.zerocraft.in` (Active), `cdn.zerocraft.in` (Initializing at setup time)
- Public development URL: disabled

## Upload checklist

Upload the two files from the user-provided Inter package with the exact object keys
shown above. Verify both objects return `200`, `Content-Type: font/ttf`, and a cache
policy suitable for immutable versioned assets before deploying Web or Store.

The original source package is under `D:\downloads\Inter\` and is licensed under
the included `OFL.txt`.

## CORS

R2 rejected the attempted browser policy as invalid and it was not saved. Reapply a
minimal valid R2 CORS policy from the Cloudflare dashboard/API after object upload,
then verify a cross-origin `GET` from `https://zerocraft.in` and
`https://store.zerocraft.in`.
