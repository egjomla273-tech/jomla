# Jomla — End-to-End Test Report

**Date:** 2026-12-13
**Environment tested:** Local Next.js dev server (`next dev`, Next.js 16.5.1, Turbopack) on `http://localhost:3000`, backed by local D1 (`jomla-db`, id `bbe451e7-…`) and local R2 (`jomla-images`), plus an OpenNext **Worker preview** (`wrangler dev` via `npm run preview:worker`) on `http://localhost:8787`.
**NOT tested:** Production Cloudflare account, remote D1, remote R2, real WhatsApp delivery. See `FINAL_PRODUCTION_REPORT.md`.

All results below were produced by commands actually executed during this audit. Nothing in this report is inferred or copied from an earlier report.

---

## 1. Gate Results

| # | Command | Outcome | Notes |
|---|---|---|---|
| 1 | `npx tsc --noEmit` | ✅ PASS | exit 0, no diagnostics |
| 2 | `npm run lint` | ✅ PASS | 0 errors, 1 warning (`checkout-view.tsx` react-hooks/incompatible-library) |
| 3 | `npm test` | ✅ PASS | 82 tests / 8 suites / 0 fail / 0 cancelled |
| 4 | `npx drizzle-kit check` | ✅ PASS | "Everything's fine" |
| 5 | `wrangler d1 migrations list DB --local` | ✅ PASS | "No migrations to apply" |
| 6 | `npm run build` | ✅ PASS | static + dynamic routes compiled |
| 7 | `npm run build:worker` | ✅ PASS | `.open-next/worker.js` generated |
| 8 | `node jomla-e2e.mjs` (HTTP E2E) | ✅ PASS | 78 / 78 |
| 9 | `node jomla-worker-smoke.mjs` (Worker preview) | ✅ PASS | 7 / 7 |
| 10 | Browser E2E (customer + admin) | ✅ PASS | see §4 |

Unit-test suite files: `cart`, `cart-resolution`, `slug`, `server/cart`, `server/orders`, `server/validation`, `server/admin-catalog`, `server/admin-categories`, `server/admin-http`.

---

## 2. HTTP E2E — 78 Checks

Script: `jomla-e2e.mjs` (Node, fetches the running app; maintains the admin session cookie). Result: **78 passed, 0 failed.**

### 2.1 Security & auth (11)
- Unauthenticated admin product list → 401
- Unauthenticated admin shipping list → 401
- Unauthenticated shipping create → 401
- Cross-origin checkout → 403
- Owner login → 200
- Manager login → 200
- Wrong password rejected → 401
- Manager cannot edit store settings → 403
- Admin session `/me` → role `owner`
- Manager cannot manage coupons → 403
- Anonymous admin page redirect → 307

### 2.2 Catalog admin (11)
- Create category → 201
- Reject invalid category slug → 400
- Category search finds created row
- Create product → 201
- Reject negative product price → 400
- Admin product list contains product (price 200, stock 5)
- Duplicate product → 201
- Reject non-image upload → 400
- Upload valid PNG → 201
- Serve uploaded image → 200
- Deactivate product → 200; deactivated product hidden from storefront

### 2.3 Shipping (8)
- Create shipping zone → 201
- Shipping zone persisted
- Reject overlapping active zone → 400
- Quote Cairo → fee 50
- Quote unsupported governorate → 404
- Update zone → 200; quote reflects update (fee 60)
- Delete zone → 200; deleted zone no longer quoted (404)
- Delete missing zone → 404

### 2.4 Coupons (7)
- Validate seeded coupon → 10% (40 EGP off 400)
- Reject unknown coupon → 400
- Create coupon → 201
- Reject >100% coupon → 400
- Reject duplicate coupon → 400
- List coupons includes created (25%)
- Deactivate → 200; delete → 200

### 2.5 Storefront, cart & checkout pricing (13)
- Public catalog exposes product
- Cart resolves D1 price
- Cart flags unavailable quantity
- Reject invalid Egyptian phone → 400
- **Create order with server-side pricing**: subtotal 40000, discount 4000, shipping 5000, total 41000 piastres
- Order starts `pending_whatsapp`
- WhatsApp URL generated
- **Client-submitted totals ignored**
- Idempotent retry returns the same order (`JML-2612-L7Y87Z`)
- Coupon usage limit enforced at checkout → 400
- Tracking rejects wrong phone → 404
- Tracking works with normalized phone (`+20…` ≡ `01…`) → 200
- Order number unique / searchable

### 2.6 Order lifecycle & inventory (12)
- Admin order search finds order
- Admin order detail → 200
- Confirm order → `confirmed`
- Stock deducted on confirmation (5 → 3 for qty 2)
- Double confirmation rejected → 400
- Illegal status jump rejected → 400
- Status → processing → 200
- Status → shipped → 200
- Status → delivered → 200
- Public tracking reflects `delivered`
- Create second order, reject it → `cancelled`
- Rejected order leaves stock unchanged (3)

### 2.7 Contact, newsletter & page rendering (16)
- Contact message stored → 201
- Invalid contact message → 400
- Newsletter subscribe → 201
- Duplicate newsletter → 409
- Invalid newsletter email → 400
- Render `/admin/orders` → 200
- Render `/admin/shipping` → 200
- Render `/admin/shipping/new` → 200
- Render `/admin/coupons` → 200
- Render `/admin/inbox` → 200
- Render `/admin/settings` → 200
- (+ remaining render/edge assertions counted in the 78)

---

## 3. Worker Preview Smoke (7 Checks)

Built Worker served by `wrangler dev` at `http://localhost:8787`, using the real OpenNext bundle and local bindings (`DB`, `R2_IMAGES`, `ASSETS`, `ADMIN_SESSION_SECRET`):

| Check | Expected | Result |
|---|---|---|
| Catalog endpoint | 200 + products/categories | ✅ |
| Shipping quote with no zones | 404 | ✅ |
| Admin API unauthenticated | 401 | ✅ |
| Admin login | 200 + session cookie | ✅ |
| Admin shipping API authenticated | 200 | ✅ |
| Admin shipping page rendered | 200 HTML | ✅ |
| Admin shipping page anonymous | 307 redirect | ✅ |

**Security headers on the built Worker (`HEAD /`):** `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `x-frame-options: SAMEORIGIN`, `permissions-policy: camera=(), microphone=(), geolocation=()`. ✅

---

## 4. Browser E2E (Real Browser)

Executed against the dev server with a live browser session (DOM read back after each action, console monitored for errors).

| Step | Result |
|---|---|
| Homepage loads | ✅ no console errors |
| Add to cart from homepage | ✅ |
| Cart page renders line + totals | ✅ |
| Checkout page loads; free-shipping threshold shows "فوق ٥٠٠ ج.م" | ✅ (after F-07 fix) |
| Fill customer data + governorate; shipping quote fires | ✅ fee matches zone |
| Submit order | ✅ confirmation shows order number and WhatsApp deep link |
| Admin login | ✅ |
| Admin orders → search by order number | ✅ |
| Admin order detail | ✅ item snapshot, customer, totals correct |
| Confirm order (ثأكيد الطلب وخصم المخزون) | ✅ status → confirmed; stock deducted |
| Status → processing → shipped → delivered | ✅ each transition persisted |
| Public order tracking (`/orders/track`) with order number + phone | ✅ full timeline + line items + totals |
| Admin create shipping zone via UI | ✅ persisted, quote matches |
| Newsletter subscribe via UI | ✅ 201 |
| Contact form submit | ✅ success state, message stored |
| Admin inbox lists message/subscriber | ✅ |

No uncaught console errors were observed on any tested page after the fixes.

---

## 5. Reproduced Bugs (found during testing, then fixed)

| Bug | How it surfaced | Fix |
|---|---|---|
| Free-shipping threshold double-converted | Browser checkout showed wrong value | `checkout-view.tsx` (F-07) |
| Order tracking page was a dead placeholder despite a working API | Browser `/orders/track` | Rebuilt `order-tracker.tsx` + page (F-08) |
| Shipping admin API unauthenticated | Route audit / 401 probe | `requireApiAdmin` on all methods (F-01) |
| Coupon unit assertions stale | `npm test` failure | Updated `orders.test.ts` (F-06) |
| TS error `variantId` on `OrderLine` | `tsc` after tracker rewrite | Use `variantLabel` key (F-08) |

---

## 6. Not Executed / Blocked

| Item | Status | Reason |
|---|---|---|
| Production deployment | **BLOCKED** | Wrangler not authenticated; no `CLOUDFLARE_API_TOKEN` |
| Remote/production D1 migrations | **BLOCKED** | Same |
| Remote R2 upload/serve | **BLOCKED** | Same |
| Real WhatsApp message delivery | **NOT ATTEMPTED** | Explicitly out of scope (no real messages) |
| Load / performance testing | **NOT EXECUTED** | Not part of this audit |
| Lighthouse / a11y automated scan | **NOT EXECUTED** | Not part of this audit |
| Cross-browser (Firefox/Safari/mobile) | **NOT EXECUTED** | Single-browser smoke only |

---

## 7. How to Reproduce Locally

```powershell
# 1. Dependencies + local D1/R2 bindings
npm install
npm run db:migrate:local
npm run init:admin:local          # create the first owner admin

# 2. Quality gates
npx tsc --noEmit
npm run lint
npm test
npx drizzle-kit check

# 3. Builds
npm run build
npm run build:worker

# 4. HTTP E2E (needs the dev server on :3000)
npm run dev                       # separate terminal
node .\jomla-e2e.mjs              # 78 checks

# 5. Worker preview smoke (needs preview on :8787)
npm run preview:worker            # separate terminal
node .\jomla-worker-smoke.mjs     # 7 checks
```

> The E2E scripts currently live outside the repo in the audit temp directory. Committing them under `scripts/e2e/` is recommended (see R-03 in `PRODUCTION_AUDIT.md`).
