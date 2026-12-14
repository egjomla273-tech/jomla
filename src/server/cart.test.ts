import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import * as schema from "@/server/db/schema";
import type { Database } from "@/server/db";
import { resolveCartLines } from "@/server/cart";

const migrationsDir = path.join(process.cwd(), "migrations");

let miniflare: Miniflare;
let db: Database;
let tempDir: string;
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${counter}-${Math.random().toString(16).slice(2, 8)}`;
}

async function applyMigrations(
  d1: Awaited<ReturnType<Miniflare["getD1Database"]>>,
) {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      const trimmed = statement.trim();
      if (trimmed) await d1.prepare(trimmed).run();
    }
  }
}

async function seedCategory(name = "فئة اختبار", isActive = true) {
  const [row] = await db
    .insert(schema.categories)
    .values({
      name,
      slug: unique("category"),
      description: "",
      isActive,
      sortOrder: 0,
    })
    .returning();
  return row.id;
}

async function seedProduct(
  categoryId: string,
  overrides: Partial<typeof schema.products.$inferInsert> = {},
) {
  const [row] = await db
    .insert(schema.products)
    .values({
      categoryId,
      name: unique("Product"),
      slug: unique("product"),
      description: "وصف تجريبي",
      price: 10_000,
      stockQuantity: 5,
      isActive: true,
      ...overrides,
    })
    .returning();
  return row.id;
}

async function seedVariant(
  productId: string,
  overrides: Partial<typeof schema.productVariants.$inferInsert> = {},
) {
  const [row] = await db
    .insert(schema.productVariants)
    .values({
      productId,
      name: "اللون",
      value: unique("لون"),
      stockQuantity: 5,
      isActive: true,
      ...overrides,
    })
    .returning();
  return row.id;
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "jomla-cart-test-"));
  miniflare = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: `export default { async fetch() { return new Response("ok"); } };`,
      compatibilityDate: "2026-12-09",
      d1Databases: ["DB"],
      r2Buckets: ["R2_IMAGES"],
      persist: { path: tempDir },
    }),
  );

  const d1 = await miniflare.getD1Database("DB");
  await applyMigrations(d1);
  db = drizzle(d1 as never, { schema }) as unknown as Database;
});

after(async () => {
  await miniflare?.dispose();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("cart server resolution against D1", () => {
  test("uses D1 prices and stock and never mutates inventory", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, {
      price: 19_950,
      compareAtPrice: 25_000,
      stockQuantity: 4,
    });

    const result = await resolveCartLines(db, [
      {
        productId,
        variantId: null,
        quantity: 2,
        // Forged client values must be ignored.
        unitPrice: 1,
        price: 1,
        stock: 999_999,
        product: { name: "مزيف", price: 1 },
      },
    ]);

    assert.equal(result.issues.length, 0);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].unitPrice, 199.5);
    assert.equal(result.items[0].lineTotal, 399);
    assert.equal(result.items[0].maxStock, 4);
    assert.equal(result.items[0].product.name.startsWith("Product-"), true);

    const [row] = await db
      .select({ stock: schema.products.stockQuantity })
      .from(schema.products)
      .where(eq(schema.products.id, productId));
    assert.equal(row.stock, 4, "resolving a cart must not reserve stock");
  });

  test("rejects unpublished products and products in hidden categories", async () => {
    const activeCategory = await seedCategory();
    const hiddenCategory = await seedCategory("فئة مخفية", false);
    const inactiveProduct = await seedProduct(activeCategory, {
      isActive: false,
    });
    const hiddenProduct = await seedProduct(hiddenCategory);

    const result = await resolveCartLines(db, [
      { productId: inactiveProduct, variantId: null, quantity: 1 },
      { productId: hiddenProduct, variantId: null, quantity: 1 },
      { productId: "does-not-exist", variantId: null, quantity: 1 },
    ]);

    assert.equal(result.items.length, 0);
    assert.deepEqual(
      result.issues.map((issue) => issue.code),
      ["product_inactive", "category_inactive", "product_missing"],
    );
    // Every unavailable line stays persisted so it can recover on its own.
    assert.equal(result.lines.length, 3);
  });

  test("validates variant ownership, activity and availability", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId);
    const otherProductId = await seedProduct(categoryId);
    const otherVariantId = await seedVariant(otherProductId);
    const inactiveVariantId = await seedVariant(productId, { isActive: false });
    const outOfStockVariantId = await seedVariant(productId, {
      stockQuantity: 0,
    });
    const validVariantId = await seedVariant(productId, {
      price: 15_000,
      stockQuantity: 2,
    });

    const wrongVariant = await resolveCartLines(db, [
      { productId, variantId: otherVariantId, quantity: 1 },
    ]);
    assert.equal(wrongVariant.items.length, 0);
    assert.equal(wrongVariant.issues[0]?.code, "variant_invalid");

    const inactive = await resolveCartLines(db, [
      { productId, variantId: inactiveVariantId, quantity: 1 },
    ]);
    assert.equal(inactive.items.length, 0);
    assert.equal(inactive.issues[0]?.code, "variant_inactive");

    const soldOut = await resolveCartLines(db, [
      { productId, variantId: outOfStockVariantId, quantity: 1 },
    ]);
    assert.equal(soldOut.items.length, 0);
    assert.equal(soldOut.issues[0]?.code, "variant_out_of_stock");

    const valid = await resolveCartLines(db, [
      { productId, variantId: validVariantId, quantity: 5 },
    ]);
    assert.equal(valid.items.length, 1);
    assert.equal(valid.items[0].unitPrice, 150);
    assert.equal(valid.items[0].quantity, 2);
    assert.equal(valid.items[0].lineTotal, 300);
    assert.equal(valid.issues[0]?.code, "quantity_adjusted");
  });

  test("a product whose variants are all inactive is not sold as a base product", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, { stockQuantity: 5 });
    await seedVariant(productId, { isActive: false, stockQuantity: 5 });

    const result = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 1 },
    ]);

    assert.equal(result.items.length, 0);
    assert.equal(result.issues[0]?.code, "variant_required");
  });

  test("merges duplicate lines and caps them at available stock", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, { stockQuantity: 3 });

    const result = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 2 },
      { productId, variantId: null, quantity: 2 },
      { productId, variantId: "   ", quantity: 1 },
    ]);

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].quantity, 3);
    assert.deepEqual(result.lines, [
      { productId, variantId: null, quantity: 3 },
    ]);
    assert.equal(result.issues[0]?.code, "quantity_adjusted");
  });

  test("re-resolves current prices when the catalog changes", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, {
      price: 10_000,
      compareAtPrice: 12_000,
      stockQuantity: 10,
    });

    const beforeChange = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 1 },
    ]);
    assert.equal(beforeChange.items[0].unitPrice, 100);
    assert.equal(beforeChange.items[0].product.oldPrice, 120);

    await db
      .update(schema.products)
      .set({ price: 9_000, compareAtPrice: null })
      .where(eq(schema.products.id, productId));

    const afterChange = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 1 },
    ]);
    assert.equal(afterChange.items[0].unitPrice, 90);
    assert.equal(afterChange.items[0].product.oldPrice, undefined);
  });

  test("revalidates inventory after an item was added to the cart", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, { stockQuantity: 8 });

    const initial = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 8 },
    ]);
    assert.equal(initial.items[0].quantity, 8);
    assert.equal(initial.issues.length, 0);

    await db
      .update(schema.products)
      .set({ stockQuantity: 2 })
      .where(eq(schema.products.id, productId));

    const refreshed = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 8 },
    ]);
    assert.equal(refreshed.items[0].quantity, 2);
    assert.equal(refreshed.issues[0]?.code, "quantity_adjusted");
    assert.deepEqual(refreshed.lines, [
      { productId, variantId: null, quantity: 2 },
    ]);
  });

  test("an item that becomes unavailable is reported, not silently dropped", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, { stockQuantity: 4 });

    await db
      .update(schema.products)
      .set({ stockQuantity: 0 })
      .where(eq(schema.products.id, productId));

    const result = await resolveCartLines(db, [
      { productId, variantId: null, quantity: 4 },
    ]);

    assert.equal(result.items.length, 0);
    assert.equal(result.issues[0]?.code, "out_of_stock");
    assert.deepEqual(result.lines, [
      { productId, variantId: null, quantity: 4 },
    ]);
  });

  test("ignores invalid ids, invalid quantities and empty carts", async () => {
    const empty = await resolveCartLines(db, []);
    assert.deepEqual(empty, { items: [], issues: [], lines: [] });

    const invalid = await resolveCartLines(db, [
      { productId: "", quantity: 1 },
      { productId: "x".repeat(500), quantity: 1 },
      { productId: "valid-but-missing", quantity: 0 },
      { productId: "valid-but-missing", quantity: -2 },
      { productId: "valid-but-missing", quantity: 1.5 },
      null,
      42,
    ]);

    // Non-integer quantities are floored (1.5 -> 1), while zero/negative
    // quantities and over-long ids are dropped before the D1 query.
    assert.deepEqual(invalid.lines, [
      { productId: "valid-but-missing", variantId: null, quantity: 1 },
    ]);
    assert.equal(invalid.items.length, 0);
    assert.equal(invalid.issues[0]?.code, "product_missing");
  });

  test("concurrent resolutions are read-only and deterministic", async () => {
    const categoryId = await seedCategory();
    const productId = await seedProduct(categoryId, { stockQuantity: 6 });

    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        resolveCartLines(db, [
          { productId, variantId: null, quantity: 4 },
        ]),
      ),
    );

    for (const result of results) {
      assert.equal(result.items.length, 1);
      assert.equal(result.items[0].quantity, 4);
      assert.deepEqual(result.lines, [
        { productId, variantId: null, quantity: 4 },
      ]);
    }

    const [row] = await db
      .select({ stock: schema.products.stockQuantity })
      .from(schema.products)
      .where(eq(schema.products.id, productId));
    assert.equal(row.stock, 6);
  });
});
