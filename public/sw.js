/**
 * Jomla Service Worker for PWA
 *
 * Registered from src/app/layout.tsx with scope "/".
 * Caches only safe static assets and the last successful page documents.
 * Never caches user data, API responses or Next.js build assets.
 *
 * Update model:
 * - Every deployment that changes this file gets a new cache generation.
 * - Old Jomla caches are deleted on activate.
 * - Navigations are network-first, so freshly deployed HTML is never paired
 *   with JavaScript chunks from an older build.
 * - Offline support comes from the last successful page plus a static
 *   /offline.html shell.
 */

const CACHE_PREFIX = "jomla-pwa-";
const CACHE_VERSION = "v3";
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`;
const PAGE_CACHE = `${CACHE_PREFIX}pages-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const SW_PATH = "/sw.js";

// Only same-origin, deployment-independent assets may be pre-cached.
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-192x192.svg",
  "/icons/icon-512x512.svg",
  "/icons/icon-192x192-maskable.svg",
  "/icons/icon-512x512-maskable.svg",
];

// These routes must never be written into a cache.
const UNSAFE_PATH_PREFIXES = [
  "/_next/",
  "/api/",
  "/cart",
  "/checkout",
  "/orders",
  "/wishlist",
  "/auth",
  "/login",
  "/register",
  "/profile",
];

const STATIC_ASSET_PATTERN =
  /\.(?:png|jpe?g|webp|gif|avif|svg|ico|css|js|woff2?|ttf|eot)$/i;

function isUnsafePath(pathname) {
  return UNSAFE_PATH_PREFIXES.some(
    (prefix) =>
      pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
  );
}

function isStaticAsset(pathname) {
  return (
    STATIC_ASSET_PATTERN.test(pathname) ||
    pathname === "/manifest.json" ||
    /\/(?:favicon|apple-touch-icon)\.\w+$/i.test(pathname)
  );
}

function isImagePath(pathname) {
  return /\.(?:png|jpe?g|webp|gif|avif|svg|ico)$/i.test(pathname);
}

async function offlineDocument() {
  const cached = await caches.match(OFFLINE_URL);
  if (cached) return cached;

  return new Response(
    "<!doctype html><html lang=\"ar\" dir=\"rtl\"><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<title>جُملة - لا يوجد اتصال</title>" +
      "<body style=\"font-family:system-ui,sans-serif;text-align:center;padding:3rem;background:#F9F4F1;color:#4a4a4a\">" +
      "<h1>لا يوجد اتصال بالشبكة</h1><p>تحققي من الاتصال وحاولي مرة أخرى.</p>" +
      "<button onclick=\"location.reload()\" style=\"padding:.8rem 1.6rem;border:0;border-radius:.5rem;background:#BB86FC;color:#fff;font-size:1rem\">إعادة المحاولة</button>" +
      "</body></html>",
    {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}

function unavailableResponse() {
  return new Response("Service Unavailable", {
    status: 503,
    statusText: "Service Unavailable",
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function putInCache(cache, request, response) {
  if (!response || !response.ok) return;

  try {
    await cache.put(request, response.clone());
  } catch {
    // Quota errors or opaque responses must never break the fetch handler.
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept cross-origin requests.
  if (url.origin !== self.location.origin) return;

  // Never intercept the service worker itself. The browser must be able to
  // check for an updated worker without going through an old worker cache.
  if (url.pathname === SW_PATH) return;

  // Next.js build output is deployment-specific. Let the browser/CDN handle
  // it directly; caching it can mix chunk hashes from different deployments.
  if (url.pathname.startsWith("/_next/")) return;

  // API responses are always live and must never be cached.
  if (url.pathname.startsWith("/api/")) return;

  // Navigations: network-first with an offline fallback. Successful page
  // documents are cached (except sensitive routes) so offline still works.
  if (request.mode === "navigate") {
    event.respondWith(
      networkFirstNavigation(event, !isUnsafePath(url.pathname)),
    );
    return;
  }

  if (url.pathname === "/manifest.json") {
    event.respondWith(networkFirst(event));
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event));
    return;
  }

  event.respondWith(networkFirst(event));
});

/**
 * Network-first navigation with cached-page and offline-shell fallbacks.
 */
async function networkFirstNavigation(event, cacheable) {
  const request = event.request;
  const pageCache = await caches.open(PAGE_CACHE);

  try {
    const response = await fetch(request);

    if (cacheable && response && response.ok) {
      const copy = response.clone();
      event.waitUntil(putInCache(pageCache, request, copy));
    }

    return response;
  } catch {
    const cachedPage = await pageCache.match(request);
    if (cachedPage) return cachedPage;

    return offlineDocument();
  }
}

/**
 * Stale-while-revalidate for static assets.
 *
 * The previous implementation left the background fetch promise unhandled
 * while returning a cached response. When the device was offline, that
 * rejected with "TypeError: Failed to fetch". The network promise is now
 * always caught and registered with event.waitUntil.
 */
async function staleWhileRevalidate(event) {
  const request = event.request;
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => putInCache(cache, request, response).then(() => response))
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(networkPromise);
    return cached;
  }

  const response = await networkPromise;
  if (response) return response;

  const url = new URL(request.url);
  if (isImagePath(url.pathname)) {
    return new Response(null, { status: 204, statusText: "No Content" });
  }

  return unavailableResponse();
}

/**
 * Network-first strategy with cache fallback for non-navigation requests.
 */
async function networkFirst(event) {
  const request = event.request;
  const cache = await caches.open(STATIC_CACHE);

  try {
    const response = await fetch(request);

    if (response && response.ok) {
      event.waitUntil(putInCache(cache, request, response.clone()));
    }

    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;

    return unavailableResponse();
  }
}

/**
 * Install event: pre-cache deployment-independent core assets.
 *
 * Individual failures are tolerated so one missing icon cannot prevent the
 * service worker from installing.
 */
self.addEventListener("install", (event) => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: "reload" }));
          } catch {
            // Keep installing; the offline fallback still has a runtime shell.
          }
        }),
      ),
    ),
  );
});

/**
 * Activate event: remove every cache from an older Jomla generation, then
 * take control of open clients so the next navigation uses the new policy.
 */
self.addEventListener("activate", (event) => {
  const activeCaches = new Set([STATIC_CACHE, PAGE_CACHE]);

  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              cacheName.startsWith("jomla-") && !activeCaches.has(cacheName),
          )
          .map((cacheName) => caches.delete(cacheName)),
      );

      await self.clients.claim();
    })(),
  );
});

// Allows a waiting worker to activate immediately when the page asks it to.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
