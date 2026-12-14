# Jomla — Production Readiness & Security Audit

**Date:** 2026-12-13
**Auditor:** Automated engineering audit (independent re-verification)
**Scope:** Full repository `E:\work\jomla` — Next.js 16.5.1 storefront, Admin, Cloudflare Workers/OpenNext deployment, D1, R2.
**Baseline commit:** `e9f179e first commit` (all audit changes uncommitted)
**Method:** Read the entire codebase, then re-run every build/test/migration check and exercise the app end-to-end through HTTP and a real browser. Claims from the pre-existing `FINAL_REPORT.md` were treated as unverified and re-tested; several were contradicted by the code and are corrected below.

---

## 1. Executive Summary

The application is **functionally complete and passes all locally executable quality gates**. The complete purchasing and order-management lifecycle was verified end-to-end (storefront → cart → checkout → WhatsApp handoff → admin confirmation → processing → shipped → delivered → public tracking), including stock deduction, coupon reservation/consumption, and rejection semantics.

However, **production (live Cloudflare) verification is BLOCKED**: this environment has no Cloudflare credentials (Wrangler not authenticated, no `CLOUDFLARE_API_TOKEN`). No production deployment, remote migration, or live-env smoke test was performed. Therefore the project **must not** be declared production-READY on the basis of this audit alone. See `FINAL_PRODUCTION_REPORT.md` for the verdict matrix.

**Quality gates (all re-run during this audit):**

| Gate | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | ✅ 0 errors |
| ESLint | `npm run lint` | ✅ 0 errors, 1 warning (pre-existing, see F-14) |
| Unit/Integration | `npm test` | ✅ 82 passed / 0 failed (8 suites) |
| Schema/migration drift | `npx drizzle-kit check` | ✅ clean |
| Local migrations | `wrangler d1 migrations list DB --local` | ✅ up to date (0000–0005) |
| Production build | `npm run build` | ✅ success |
| Worker bundle | `npm run build:worker` | ✅ success (`.open-next/worker.js`) |
| Local HTTP E2E | `jomla-e2e.mjs` | ✅ 78/78 checks |
| Worker-preview smoke | `jomla-worker-smoke.mjs` | ✅ 7/7 checks |
| Browser E2E | Real browser | ✅ customer + admin journeys pass |

**Codebase size:** 187 source files (~22,600 LOC), 32 pages, 29 API route groups, 6 D1 migrations.

---

## 2. Architecture Observed

- **Framework:** Next.js 16.5.1 (App Router, React 19.3, Turbopack dev), deployed to **Cloudflare Workers** via `@opennextjs/cloudflare`.
- **Data:** Cloudflare **D1** through Drizzle ORM; schema in `src/server/db/schema.ts`; SQL migrations in `migrations/` (mirrored metadata in `drizzle/`).
- **Media:** **R2** bucket `jomla-images`; uploads validated by MIME/extension/size, served via `/api/images/...` (`next/image` disabled intentionally — OpenNext image handler would require the Images binding, see `next.config.ts`).
- **Auth:** Custom admin session — PBKDF2-SHA256 (210k iterations) password hashes, HMAC-SHA256 signed cookie `jomla_admin_session` (12h), roles `owner`/`manager`. Login rate-limited.
- **Commerce model:** Cash-on-delivery with **WhatsApp handoff**. Order is created server-side; customer opens a pre-filled WhatsApp message; admin confirms manually, which is when stock is deducted.
- **Pricing integrity:** All totals recomputed server-side at checkout from D1 product/variant/shipping/coupon data. Client-submitted totals are ignored (verified).
- **Cart:** Server-resolved cart (`/api/cart`) so displayed price always comes from the DB.

---

## 3. Findings

Severity: **Critical** = blocks production; **High** = security/data-integrity risk; **Medium** = incorrect behavior; **Low** = hygiene/quality.

### Fixed during this audit

| ID | Severity | Area | Finding | Resolution |
|---|---|---|---|---|
| F-01 | **High** | Security | `GET/POST/PUT/DELETE/PATCH /api/admin/shipping` checked only same-origin, **not authentication**. An unauthenticated same-origin request could list, create, modify or delete shipping zones. | Added `requireApiAdmin()` to all five methods; unified validation schema; correct 401/404 responses. Verified: unauthenticated → 401 (E2E). |
| F-02 | **High** | Feature integrity | Shipping admin API existed but the admin UI was missing/broken (no create/edit/list management), and the server data layer swallowed errors. | Rewrote `shipping-table.tsx`, `shipping/page.tsx`, `layout.tsx`, shared `shipping-zone-form.tsx`, `new/` and `[id]/edit/` pages; hardened `admin-marketing.ts` (search/status filters, `AdminNotFoundError`, nested conflict-cause detection). Verified through browser and 78-check E2E. |
| F-03 | **High** | Feature integrity | Contact form and newsletter were non-functional / unpersisted. | Added `src/lib/contact.ts` (Zod schemas + WhatsApp URL builder), `POST /api/contact` (origin check, rate limit, persisted to `store_settings`, returns resolved WhatsApp number), `POST /api/newsletter` (validation, rate limit, case-insensitive duplicate → 409). Rewrote both forms. |
| F-04 | **Medium** | Admin coverage | No admin UI/API for coupons despite coupons being used by checkout. | Added `/api/admin/coupons` (+ `[id]`, `[id]/status`), server-loaded `coupon-manager.tsx`, `/admin/coupons` page/layout. Owner-only (manager → 403, verified). |
| F-05 | **Medium** | Admin coverage | No admin surface for contact messages / newsletter subscribers. | Added `/admin/inbox` page listing stored messages and subscribers. |
| F-06 | **Medium** | Business logic | Coupon `reservedCount`/`usedCount` transitions were under-specified; stale unit-test assertions contradicted the (correct) runtime behavior. | Updated `src/server/orders.test.ts` assertions to the actual policy: reservation at order creation, consumption on admin confirmation, release on rejection. Runtime verified (limit enforced at checkout; double-confirm rejected). |
| F-07 | **Medium** | Checkout display | Free-shipping threshold was divided by 100 a second time and labelled with a duplicate currency suffix. | Fixed in `checkout-view.tsx`; browser confirmed `الشحن المجاني للطلبات فوق ٥٠٠ ج.م`. |
| F-08 | **Medium** | Feature gap | `/orders/track` and the tracker component were placeholders ("غير متاح مؤقتًا") even though `trackOrder()` and `/api/orders/track` already existed and were tested. | Rebuilt `order-tracker.tsx` (form + timeline + line items + totals using `orderStatusConfig`) and rewrote `orders/track/page.tsx`. Browser verified tracking a delivered order by order number + phone. |
| F-09 | **Low** | Security UX | Login returned distinct "email incorrect" vs "password incorrect" messages, enabling account enumeration. | Unified to `بيانات الدخول غير صحيحة` for both branches in `session.ts`. |
| F-10 | **Low** | Security headers | No baseline security headers were set. | Added `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` in `next.config.ts`; verified on the built Worker via preview. |
| F-11 | **Low** | Admin robustness | Coupon update/delete/toggle did not return proper 404 for missing IDs and could leak raw SQL errors. | Added `.returning()` checks + `AdminNotFoundError`, safe validation messages. |
| F-12 | **Low** | Newsletter race | Two simultaneous identical subscriptions could surface a raw 500 instead of 409. | Catch `UNIQUE constraint` → 409. |

### Verified as already-correct (no change needed)

- **F-13 (Info):** Every admin API route either authenticates via `requireApiAdmin()` or is the public login endpoint. Confirmed route-by-route.
- **F-14 (Low, accepted):** `checkout-view.tsx:118` triggers one React-Compiler lint *warning* because `react-hook-form`'s `watch()` is not memoizable. This is a known library limitation, not a defect; it does not fail lint (`--max-warnings` not enforced) and does not affect correctness. Left as-is to avoid a risky rewrite.
- **F-15 (Info):** The only `dangerouslySetInnerHTML` is JSON-LD product structured data, with `<` escaped via `.replace(/</g,"\u003c")` — not an XSS vector.
- **F-16 (Info):** CSRF: admin session cookie is `SameSite=Lax`; state-changing routes additionally call `verifySameOrigin()` and reject cross-origin (`Sec-Fetch-Site` fallback). Verified cross-origin checkout → 403.
- **F-17 (Info):** Rate limiting is D1-backed (fixed window), applied to admin login, contact, newsletter, tracking, and checkout. Worker-safe because D1 serializes writes.
- **F-18 (Info):** Stock integrity: confirmation deducts stock inside a transaction with a `stock >= qty` guard; double-confirmation and illegal status jumps are rejected; rejection does not deduct stock.

### Open findings / residual risks (not fixed)

| ID | Severity | Finding | Recommendation |
|---|---|---|---|
| R-01 | **High** | **Plaintext credentials file in repo root:** an untracked file named `.txt` contains an email address and what appears to be a password. It is not git-ignored, so it could be committed accidentally. | Delete the file, rotate the credential if it is real, and add it to `.gitignore`. Not removed by the auditor because it may be user-owned data. |
| R-02 | **High** | **Production environment entirely unverified.** No live D1 migration, no deployed Worker, no live smoke test, no R2 binding check, no production secret check (`ADMIN_SESSION_SECRET`, WhatsApp fallback). | Authenticate Wrangler / set `CLOUDFLARE_API_TOKEN`, then run the deployment checklist in `FINAL_PRODUCTION_REPORT.md`. |
| R-03 | **Medium** | No automated **browser** test is committed to the repo; the E2E/browser checks are ad-hoc scripts in a temp directory. | Add a CI-runnable Playwright/HTTP suite and a `test:e2e` script. |
| R-04 | **Medium** | No **CSP** (Content-Security-Policy) header. | Add a report-only CSP first, then enforce, after cataloguing inline scripts/styles. |
| R-05 | **Medium** | No structured error reporting / uptime monitoring; `console.error` only. | Wire Cloudflare Workers Logs/observability + an alerting sink. |
| R-06 | **Low** | Admin session has no server-side revocation list; signing secret rotation logs everyone out at once. | Acceptable for current scale; document the rotation procedure. |
| R-07 | **Low** | No `Strict-Transport-Security` header / explicit HTTPS redirect at app level. | Cloudflare enforces HTTPS at the edge — confirm "Always Use HTTPS" is on for the zone. |
| R-08 | **Low** | `wrangler.toml` uses `workers_dev = true` for production. | Disable `workers_dev` (or restrict) once a custom domain is attached, to avoid an alternate entry point. |
| R-09 | **Low** | Database backup/restore and D1 Time Travel retention are not documented. | Document restore procedure and test it on staging. |
| R-10 | **Low** | `FINAL_REPORT.md` and `SMOKE_TEST.md` predate this audit and contain unverified/optimistic claims. | Superseded by this audit's three reports; treat the old files as historical. |

---

## 4. Security Review Detail

| Control | Status | Evidence |
|---|---|---|
| Admin auth on all admin APIs | ✅ Verified | Route audit + 401 responses in E2E |
| Role enforcement (owner vs manager) | ✅ Verified | manager → 403 on settings & coupons |
| Password storage | ✅ Verified | PBKDF2-SHA256, 210k iterations, per-user salt, constant-time compare |
| Session signing | ✅ Verified | HMAC-SHA256 over base64url payload with expiry |
| Session cookie flags | ✅ Verified | `HttpOnly`, `SameSite=Lax`, `Secure` in production |
| CSRF / origin checks | ✅ Verified | `verifySameOrigin` on all state-changing + admin routes; cross-origin → 403 |
| SQL injection | ✅ Verified | Drizzle parameterized queries throughout; no string-built SQL |
| XSS | ✅ Verified | No raw HTML besides escaped JSON-LD; React escaping elsewhere |
| Upload validation | ✅ Verified | MIME/extension/size checks; non-image upload → 400; image served from R2 |
| Rate limiting | ✅ Verified | D1 fixed-window limiter on auth/contact/newsletter/track/checkout |
| Account enumeration | ✅ Fixed | Unified login error (F-09) |
| Secrets in repo | ⚠️ See R-01 | `.env*` and `.dev.vars` are git-ignored; an unrelated `.txt` credential file is present |
| Security headers | ✅ Added | nosniff, referrer-policy, frame-options, permissions-policy verified on Worker preview |
| CSP / HSTS | ⚠️ See R-04/R-07 | Not implemented at app layer |

No exploitable authentication bypass, IDOR, or price-tampering path was found after the F-01 fix. Client-supplied prices/totals are ignored; order idempotency keys prevent duplicate orders; coupon limits are enforced server-side.

---

## 5. Data Integrity Review

- **Server-side pricing:** verified — intentionally wrong client totals produced the correct server totals (`41000` piastres = 410 EGP).
- **Idempotency:** repeated checkout with the same key returns the same order number.
- **Stock:** deducted exactly once at confirmation (3 → 3 across reject/no-op cases; deducted on confirm); double confirm and illegal status jumps rejected.
- **Coupons:** reserved at creation, consumed at confirmation, released on rejection; usage limit blocks checkout → 400.
- **Order status machine:** constrained transitions enforced (`pending_whatsapp → confirmed → processing → shipped → delivered`, plus cancel), verified step-by-step.
- **Shipping zones:** overlapping active governorates rejected (400); quote reflects create/update/delete immediately.

---

## 6. Production Blockers

1. **No Cloudflare authentication** — cannot deploy or verify the live environment. This is the single hard blocker for a READY verdict.
2. **R-01 plaintext credential file** — must be removed/rotated before any push.
3. **Live D1 migrations 0000–0005 not applied to production** — only local was verified.
4. **Production secrets not confirmed** — `ADMIN_SESSION_SECRET`, optional `WHATSAPP_STORE_PHONE` / `R2_PUBLIC_URL`, and the first owner admin (`init:admin:production`).

---

## 7. Conclusion

Code quality, security posture, and business-logic integrity are **production-grade for the verified local/preview environment**, and every locally executable gate passes. The application is **not yet proven production-ready** because the live Cloudflare environment could not be reached in this session. Follow the deployment checklist in `FINAL_PRODUCTION_REPORT.md`; completing it should be sufficient to upgrade the verdict to READY, assuming the open findings R-01 and R-04/R-05 are addressed or explicitly accepted.
