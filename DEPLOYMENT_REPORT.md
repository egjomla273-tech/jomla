# Cloudflare Worker Rename Report

## Overview
Renamed Cloudflare Worker from `jomla` to `store` while preserving the `jomla-eg` account subdomain.

## Configuration Changes

### wrangler.toml
- **Changed**: `name = "jomla"` → `name = "store"`
- **Preserved**: All bindings (D1, R2, compatibility flags, assets)

### Site URL Updates
| File | Old Default | New Default |
|------|-------------|-------------|
| `src/app/sitemap.ts` | `https://jomla.store` | `https://store.jomla-eg.workers.dev` |
| `src/app/robots.ts` | `https://jomla.store` | `https://store.jomla-eg.workers.dev` |
| `src/app/layout.tsx` | `https://jomla.store` | `https://store.jomla-eg.workers.dev` |

### Test Updates
- `src/server/orders.test.ts`: Updated test Request origins
- `src/server/admin-http.test.ts`: Updated test Request origins

## Worker Naming
| Before | After |
|--------|-------|
| `jomla.jomla-eg.workers.dev` | `store.jomla-eg.workers.dev` |

## Build Status
- ✅ `npm run build:worker` completes successfully

## Deployment Script
Unchanged: `opennextjs-cloudflare build && opennextjs-cloudflare deploy --env production`

## New Production URL
`https://store.jomla-eg.workers.dev`

## Verification
- Worker account subdomain `jomla-eg` preserved
- No naming conflicts detected
- All existing bindings preserved
- Build succeeds
- Deployment script intact