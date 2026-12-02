# Cloudflare Admin DNS Setup Report

Date: 2026-12-02 (Asia/Calcutta)

## Zone verification

- Zone: `zerocraft.in`
- Account: Cloudflare account ending `e351b8`
- Zone status: Active / Full DNS setup
- Existing records inspected: 21
- Existing `admin` record before change: none found

## Change applied

| Field | Value |
|---|---|
| Type | CNAME |
| Name | `admin` (`admin.zerocraft.in`) |
| Target | `cname.vercel-dns-0.com` |
| Proxy | DNS only / unproxied |
| TTL | Auto |

The target is based on Vercel's current DNS documentation for CNAME records. Unrelated records, nameservers, Workers routes, mail records, and proxy settings were not changed.

## Verification

- Cloudflare record visible after save: **PASS**
- Public DNS via Cloudflare `1.1.1.1`: **PASS** — CNAME resolves to `cname.vercel-dns-0.com`
- Public DNS via Google `8.8.8.8`: **PASS** — target addresses returned
- Vercel domain status: **BLOCKED** — Vercel still displays `Proxy Detected`; no deployment is attached yet.
