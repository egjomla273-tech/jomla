import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  resolveApiAdmin,
  verifySameOrigin,
} from "@/server/admin-http";
import type { AdminRecord } from "@/server/db/schema";

const admin: AdminRecord = {
  id: "admin-1",
  name: "مديرة",
  email: "admin@example.com",
  passwordHash: "hash",
  role: "owner",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("admin API security", () => {
  test("rejects requests without an authenticated admin", async () => {
    const result = resolveApiAdmin(null);
    assert.ok(result.response);
    assert.equal(result.response.status, 401);
    const body = (await result.response.json()) as { error?: string };
    assert.match(body.error ?? "", /غير مصرح/);
  });

  test("passes the authenticated admin through", () => {
    const result = resolveApiAdmin(admin);
    assert.equal(result.admin?.id, admin.id);
    assert.equal(result.response, undefined);
  });

  test("accepts same-origin writes", () => {
    const request = new Request("https://store.jomla-eg.workers.dev/api/admin/categories", {
      method: "POST",
      headers: {
        origin: "https://store.jomla-eg.workers.dev",
        host: "store.jomla-eg.workers.dev",
      },
    });

    assert.equal(verifySameOrigin(request), null);
  });

  test("rejects cross-origin writes", async () => {
    const request = new Request("https://store.jomla-eg.workers.dev/api/admin/categories", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "store.jomla-eg.workers.dev",
      },
    });

    const response = verifySameOrigin(request);
    assert.ok(response);
    assert.equal(response.status, 403);
  });

  test("rejects metadata requests from another site", async () => {
    const request = new Request("https://store.jomla-eg.workers.dev/api/admin/categories", {
      method: "POST",
      headers: {
        "sec-fetch-site": "cross-site",
        host: "store.jomla-eg.workers.dev",
      },
    });

    const response = verifySameOrigin(request);
    assert.ok(response);
    assert.equal(response.status, 403);
  });
});
