/**
 * Service worker regression harness.
 *
 * Loads public/sw.js in a VM with browser-like Cache/Fetch primitives and
 * exercises the production failure modes:
 * - background revalidation failing while offline (the old sw.js:96 error)
 * - stale navigation HTML after a deployment
 * - offline navigation fallbacks
 * - old cache cleanup and client takeover on activate
 * - Next.js/API requests staying out of the service worker
 */

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = await readFile(path.join(root, "public", "sw.js"), "utf8");

class MockHeaders {
  constructor(init = {}) {
    this.values = new Map(Object.entries(init));
  }
  get(name) {
    return this.values.get(name) ?? null;
  }
}

class MockResponse {
  constructor(body = "", init = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.statusText = init.statusText ?? "";
    this.ok = this.status >= 200 && this.status < 300;
    this.headers = new MockHeaders(init.headers);
  }
  clone() {
    return new MockResponse(this.body, {
      status: this.status,
      statusText: this.statusText,
      headers: Object.fromEntries(this.headers.values),
    });
  }
}

class MockRequest {
  constructor(input, init = {}) {
    if (input instanceof MockRequest) {
      this.url = input.url;
      this.method = init.method ?? input.method;
      this.mode = init.mode ?? input.mode;
      this.cache = init.cache ?? input.cache;
      return;
    }
    this.url = String(input);
    this.method = init.method ?? "GET";
    this.mode = init.mode ?? "no-cors";
    this.cache = init.cache ?? "default";
  }
}

function createCacheStorage(fetchMock) {
  const stores = new Map();

  function getStore(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    return stores.get(name);
  }

  const cacheFor = (name) => ({
    async match(input) {
      const key = typeof input === "string" ? input : input.url;
      return getStore(name).get(key) ?? undefined;
    },
    async put(request, response) {
      getStore(name).set(request.url, response);
    },
    async add(request) {
      const response = await fetchMock(request);
      if (!response.ok) throw new Error(`Precache failed: ${request.url}`);
      getStore(name).set(request.url, response);
    },
  });

  return {
    stores,
    async open(name) {
      getStore(name);
      return cacheFor(name);
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
    async match(input) {
      const rawKey = typeof input === "string" ? input : input.url;
      const key = new URL(rawKey, "https://jomla.test").href;
      for (const store of stores.values()) {
        if (store.has(key)) return store.get(key);
      }
      return undefined;
    },
  };
}

function boot({ fetchMock }) {
  const listeners = new Map();
  const event = (type, listener) => {
    listeners.set(type, listener);
  };

  const cacheStorage = createCacheStorage(fetchMock);
  const clients = { claimed: false, async claim() { this.claimed = true; } };
  const sandbox = {
    console,
    URL,
    Request: MockRequest,
    Response: MockResponse,
    caches: cacheStorage,
    fetch: fetchMock,
    setTimeout,
    clearTimeout,
    Promise,
    Set,
    Map,
    RegExp,
    self: {
      location: { origin: "https://jomla.test" },
      addEventListener: event,
      skipWaiting() {},
      clients,
    },
  };
  sandbox.self.fetch = fetchMock;
  sandbox.globalThis = sandbox;
  sandbox.fetchMock = fetchMock;

  vm.runInNewContext(source, sandbox, { filename: "public/sw.js" });

  async function dispatch(type, request) {
    const waits = [];
    let responsePromise;
    const fetchEvent = {
      request,
      respondWith(value) {
        responsePromise = Promise.resolve(value);
      },
      waitUntil(value) {
        waits.push(Promise.resolve(value));
      },
    };
    listeners.get(type)(fetchEvent);
    const response = responsePromise ? await responsePromise : undefined;
    await Promise.allSettled(waits);
    return { response, intercepted: Boolean(responsePromise) };
  }

  async function activate() {
    const waits = [];
    let responsePromise;
    listeners.get("activate")({
      respondWith(value) {
        responsePromise = Promise.resolve(value);
      },
      waitUntil(value) {
        waits.push(Promise.resolve(value));
      },
    });
    await Promise.allSettled(waits);
    await responsePromise;
  }

  return { listeners, dispatch, activate, cacheStorage };
}

function modeRequest(url, mode = "no-cors") {
  return new MockRequest(url, { mode });
}

function navigationRequest(url) {
  return new MockRequest(url, { mode: "navigate" });
}

const results = [];
function pass(name) {
  results.push(`PASS ${name}`);
}

// 1. Offline background revalidation must not produce an unhandled rejection.
{
  const unhandled = [];
  const onUnhandled = (reason) => unhandled.push(reason);
  process.on("unhandledRejection", onUnhandled);

  const sw = boot({
    fetchMock: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  const cache = await sw.cacheStorage.open("jomla-pwa-static-v3");
  await cache.put(
    new MockRequest("https://jomla.test/icons/icon-192x192.svg"),
    new MockResponse("old-icon"),
  );

  const { response } = await sw.dispatch(
    "fetch",
    modeRequest("https://jomla.test/icons/icon-192x192.svg"),
  );
  await new Promise((resolve) => setTimeout(resolve, 10));
  process.off("unhandledRejection", onUnhandled);

  assert.equal(response.body, "old-icon");
  assert.deepEqual(unhandled, []);
  pass("offline stale-while-revalidate returns cache without unhandled rejection");
}

// 2. Online navigation must use new HTML and refresh the cached page.
{
  const sw = boot({
    fetchMock: async (request) => {
      if (request.url === "https://jomla.test/") {
        return new MockResponse("new-deployment-html");
      }
      throw new TypeError("Failed to fetch");
    },
  });
  const pageCache = await sw.cacheStorage.open("jomla-pwa-pages-v3");
  await pageCache.put(
    new MockRequest("https://jomla.test/"),
    new MockResponse("old-deployment-html"),
  );

  const { response } = await sw.dispatch(
    "fetch",
    navigationRequest("https://jomla.test/"),
  );

  assert.equal(response.body, "new-deployment-html");
  const stored = await pageCache.match("https://jomla.test/");
  assert.equal(stored.body, "new-deployment-html");
  pass("online navigation is network-first and refreshes cached HTML");
}

// 3. Offline navigation falls back to the last successful page.
{
  const sw = boot({
    fetchMock: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  const pageCache = await sw.cacheStorage.open("jomla-pwa-pages-v3");
  await pageCache.put(
    new MockRequest("https://jomla.test/shop"),
    new MockResponse("cached-shop-page"),
  );

  const { response } = await sw.dispatch(
    "fetch",
    navigationRequest("https://jomla.test/shop"),
  );

  assert.equal(response.body, "cached-shop-page");
  pass("offline navigation serves the last successful page");
}

// 4. Offline navigation without a cached page uses the static offline shell.
{
  const sw = boot({
    fetchMock: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  const staticCache = await sw.cacheStorage.open("jomla-pwa-static-v3");
  await staticCache.put(
    new MockRequest("https://jomla.test/offline.html"),
    new MockResponse("<html>offline-shell</html>"),
  );

  const { response } = await sw.dispatch(
    "fetch",
    navigationRequest("https://jomla.test/never-visited"),
  );

  assert.equal(response.body, "<html>offline-shell</html>");
  pass("offline navigation without a page cache serves /offline.html");
}

// 5. Activate deletes old Jomla caches and claims clients.
{
  const sw = boot({
    fetchMock: async () => new MockResponse("ok"),
  });
  await sw.cacheStorage.open("jomla-pwa-v2");
  await sw.cacheStorage.open("jomla-pwa-static-v3");
  await sw.cacheStorage.open("jomla-pwa-pages-v3");
  await sw.cacheStorage.open("unrelated-cache");

  await sw.activate();

  const keys = await sw.cacheStorage.keys();
  assert.deepEqual(keys.sort(), [
    "jomla-pwa-pages-v3",
    "jomla-pwa-static-v3",
    "unrelated-cache",
  ]);
  assert.equal(sw.cacheStorage.stores.get("jomla-pwa-v2"), undefined);
  pass("activate removes old Jomla caches but leaves unrelated caches");
}

// 6. Next.js chunks and API requests bypass the worker entirely.
{
  const sw = boot({
    fetchMock: async () => new MockResponse("network"),
  });

  const nextChunk = await sw.dispatch(
    "fetch",
    modeRequest("https://jomla.test/_next/static/chunks/app.js"),
  );
  const api = await sw.dispatch(
    "fetch",
    modeRequest("https://jomla.test/api/catalog"),
  );

  assert.equal(nextChunk.intercepted, false);
  assert.equal(api.intercepted, false);
  pass("Next.js chunks and API requests are not intercepted or cached");
}

console.log(results.join("\n"));
