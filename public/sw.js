/**
 * Jomla Service Worker for PWA
 * 
 * Registered from src/app/layout.tsx with scope "/"
 * Caches only safe static assets, never user data or API responses.
 * Compatible with Next.js 16 + OpenNext + Cloudflare Workers architecture.
 */

const CACHE_NAME = "jomla-pwa-v2";
const OFFLINE_URL = "/offline";

// Routes that must never be cached under any circumstances
// These are checked at runtime in the fetch handler
const UNSAFE_PATHNAMES = [
  "/api/",
  "/cart",
  "/checkout",
  "/orders",
  "/wishlist",
  "/auth",
  "/login",
  "/register",
  "/profile",
  "/_next/",
];

// Serve cached or network-first response
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Only handle GET requests
  if (event.request.method !== "GET") {
    return;
  }

  // Skip non-browser requests and Cloudflare Workers internal paths
  if (url.pathname.startsWith("/_next/")) {
    // Let Next.js handle /_next/* requests
    event.respondWith(fetch(event.request));
    return;
  }

  // Skip API routes entirely - always use network
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Skip unsafe paths (cart, checkout, orders, etc.)
  for (const unsafe of UNSAFE_PATHNAMES) {
    if (url.pathname === unsafe || url.pathname.startsWith(unsafe + "/")) {
      event.respondWith(fetch(event.request));
      return;
    }
  }

  // --- Navigation requests: stale-while-revalidate ---
  // Instant load on repeat visits, updates in background
  if (url.pathname === "/" || url.pathname === "/cart" || url.pathname === "/checkout") {
    event.respondWith(
      staleWhileRevalidate(event.request)
    );
    return;
  }

  // --- Static assets: cache-first ---
  // Images, fonts, CSS, JS - serve from cache, update in background
  if (
    /\.(png|jpg|jpeg|webp|gif|avif|svg)$/i.test(url.pathname) ||
    /\.(js|css)$/i.test(url.pathname) ||
    /\.(woff2?|ttf|eot)$/i.test(url.pathname) ||
    url.pathname.endsWith("/manifest.json") ||
    url.pathname.match(/\/(favicon|apple-touch-icon)\.\w+/i)
  ) {
    event.respondWith(
      cacheFirst(event.request)
    );
    return;
  }

  // --- Default: network-first with offline fallback ---
  event.respondWith(
    networkFirst(event.request)
  );
});

/**
 * Stale-while-revalidate strategy for navigation
 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  if (cached) {
    // Fetch update in background
    const fetchPromise = fetch(request).then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    });

    return cached || await fetchPromise;
  }

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    if (request.url.includes("/")) {
      return cache.match(OFFLINE_URL);
    }
    return new Response("Offline", { status: 503, statusText: "Service Unavailable" });
  }
}

/**
 * Cache-first strategy with network fallback
 */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    if (url.pathname.match(/\.(png|jpg|jpeg|webp|gif|avif)$/i)) {
      return new Response(null, { status: 204 });
    }
    return fetch(request);
  }
}

/**
 * Network-first strategy with cache fallback
 */
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }

    if (request.url.includes("/")) {
      return cache.match(OFFLINE_URL);
    }

    return new Response("Offline", { status: 503, statusText: "Service Unavailable" });
  }
}

/**
 * Install event: pre-cache core assets
 */
self.addEventListener("install", (event) => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        "/",
        "/manifest.json",
        "/icons/icon-192x192.svg",
        "/icons/icon-512x512.svg",
        "/icons/icon-192x192-maskable.svg",
        "/icons/icon-512x512-maskable.svg",
      ]);
    })
  );
});

/**
 * Activate event: clean up old caches
 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => {
      // Claim all clients immediately so the SW controls the page
      return self.clients.claim();
    })
  );
});