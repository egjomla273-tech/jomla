import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import {
  Miniflare,
  convertV4MiniflareOptions,
} from "miniflare";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import * as schema from "@/server/db/schema";
import type { Database } from "@/server/db";
import type { ProductInput } from "@/server/validation";
import {
  AdminValidationError,
  createProduct,
  deleteProduct,
  duplicateProduct,
  getAdminProductDetail,
  listAdminProductsPage,
  updateProduct,
  updateProductStock,
} from "@/server/admin-catalog";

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

async function seedCategory(name = "فئة اختبار") {
  const [row] = await db
    .insert(schema.categories)
    .values({
      name,
      slug: unique("category"),
      description: "",
      isActive: true,
      sortOrder: 0,
    })
    .returning();
  return row.id;
}

function productInput(
  categoryId: string,
  overrides: Partial<ProductInput> = {},
): ProductInput {
  return {
    name: unique("Product"),
    slug: unique("product"),
    categoryId,
    description: "وصف تجريبي كافٍ لمنتج اختبار متكامل.",
    details: ["تفصيل أول", "تفصيل ثانٍ"],
    price: 100,
    compareAtPrice: null,
    sku: "",
    stockQuantity: 10,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    badge: "",
    tags: [],
    images: [],
    variants: [],
    ...overrides,
  };
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "jomla-d1-test-"));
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

describe("admin catalog data layer", () => {
  test("creates a product with images and variants and reads it back", async () => {
    const categoryId = await seedCategory();
    const input = productInput(categoryId, {
      price: 250.5,
      compareAtPrice: 300,
      sku: unique("SKU"),
      images: [
        { url: "/images/one.jpg", storageKey: "", alt: "أولى" },
        { url: "https://example.com/two.jpg", storageKey: "", alt: "" },
      ],
      variants: [
        { name: "اللون", value: "أحمر", sku: "", price: 260, stock: 3, isActive: true },
        { name: "اللون", value: "أزرق", sku: "", price: null, stock: 2, isActive: true },
      ],
    });

    const id = await createProduct(db, input);
    const detail = await getAdminProductDetail(db, id);

    assert.ok(detail);
    assert.equal(detail.name, input.name);
    assert.equal(detail.price, 250.5);
    assert.equal(detail.compareAtPrice, 300);
    assert.equal(detail.images.length, 2);
    assert.equal(detail.images[0].alt, "أولى");
    assert.equal(detail.variants.length, 2);
    assert.equal(detail.stockQuantity, 5);
  });

  test("rejects duplicate slugs, duplicate SKUs and unknown categories", async () => {
    const categoryId = await seedCategory();
    const sku = unique("SKU");
    const first = productInput(categoryId, { sku });
    await createProduct(db, first);

    await assert.rejects(
      () => createProduct(db, productInput(categoryId, { slug: first.slug })),
      AdminValidationError,
    );

    await assert.rejects(
      () => createProduct(db, productInput(categoryId, { sku })),
      AdminValidationError,
    );

    await assert.rejects(
      () => createProduct(db, productInput("missing-category")),
      AdminValidationError,
    );
  });

  test("lists, searches, filters, sorts and paginates on the server", async () => {
    const categoryId = await seedCategory("فئة الفرز");
    const otherCategoryId = await seedCategory("فئة أخرى");

    await createProduct(
      db,
      productInput(categoryId, {
        name: "Alpha",
        slug: unique("alpha"),
        price: 300,
        stockQuantity: 5,
        isActive: true,
      }),
    );
    await createProduct(
      db,
      productInput(categoryId, {
        name: "Beta",
        slug: unique("beta"),
        price: 100,
        stockQuantity: 1,
        isActive: false,
      }),
    );
    await createProduct(
      db,
      productInput(categoryId, {
        name: "Gamma",
        slug: unique("gamma"),
        price: 200,
        stockQuantity: 3,
        isActive: true,
      }),
    );
    await createProduct(
      db,
      productInput(otherCategoryId, {
        name: "Other",
        slug: unique("other"),
        price: 50,
      }),
    );

    const priceAsc = await listAdminProductsPage(db, {
      categoryId,
      sort: "price_asc",
      pageSize: 10,
    });
    assert.deepEqual(
      priceAsc.items.map((item) => item.name),
      ["Beta", "Gamma", "Alpha"],
    );
    assert.equal(priceAsc.total, 3);

    const nameAsc = await listAdminProductsPage(db, {
      categoryId,
      sort: "name_asc",
      pageSize: 10,
    });
    assert.deepEqual(
      nameAsc.items.map((item) => item.name),
      ["Alpha", "Beta", "Gamma"],
    );

    const searched = await listAdminProductsPage(db, {
      categoryId,
      search: "Beta",
    });
    assert.equal(searched.total, 1);
    assert.equal(searched.items[0]?.name, "Beta");

    const inactive = await listAdminProductsPage(db, {
      categoryId,
      status: "inactive",
    });
    assert.equal(inactive.total, 1);
    assert.equal(inactive.items[0]?.name, "Beta");

    const pageOne = await listAdminProductsPage(db, {
      categoryId,
      page: 1,
      pageSize: 2,
    });
    const pageTwo = await listAdminProductsPage(db, {
      categoryId,
      page: 2,
      pageSize: 2,
    });

    assert.equal(pageOne.totalPages, 2);
    assert.equal(pageOne.items.length, 2);
    assert.equal(pageTwo.items.length, 1);
    assert.equal(pageTwo.page, 2);
  });

  test("updates a product while preserving variant ids and order history", async () => {
    const categoryId = await seedCategory("فئة التحديث");
    const input = productInput(categoryId, {
      variants: [
        {
          name: "المقاس",
          value: "متوسط",
          sku: "",
          price: 100,
          stock: 4,
          isActive: true,
        },
      ],
    });
    const productId = await createProduct(db, input);
    const beforeUpdate = await getAdminProductDetail(db, productId);
    assert.ok(beforeUpdate);
    const variantId = beforeUpdate.variants[0].id;
    assert.ok(variantId);

    const [order] = await db
      .insert(schema.orders)
      .values({
        orderNumber: unique("ORD"),
        customerName: "عميلة اختبار",
        customerPhone: "01000000000",
        governorate: "القاهرة",
        city: "المعادي",
        address: "شارع الاختبار",
        subtotal: 10000,
        shippingFee: 0,
        discount: 0,
        total: 10000,
        paymentMethod: "cod",
        paymentStatus: "unpaid",
        orderStatus: "pending",
      })
      .returning();

    const [item] = await db
      .insert(schema.orderItems)
      .values({
        orderId: order.id,
        productId,
        variantId,
        productName: input.name,
        productImage: "",
        sku: null,
        variantName: "المقاس: متوسط",
        unitPrice: 10000,
        quantity: 1,
        total: 10000,
      })
      .returning();

    await updateProduct(db, productId, {
      ...input,
      name: `${input.name} محدث`,
      variants: [
        {
          id: variantId,
          name: "المقاس",
          value: "متوسط",
          sku: "",
          price: 130,
          stock: 9,
          isActive: true,
        },
      ],
    });

    const afterUpdate = await getAdminProductDetail(db, productId);
    assert.ok(afterUpdate);
    assert.equal(afterUpdate.name, `${input.name} محدث`);
    assert.equal(afterUpdate.variants.length, 1);
    assert.equal(afterUpdate.variants[0].id, variantId);
    assert.equal(afterUpdate.variants[0].stock, 9);
    assert.equal(afterUpdate.variants[0].price, 130);
    assert.equal(afterUpdate.stockQuantity, 9);

    const [storedItem] = await db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.id, item.id));
    assert.equal(storedItem.variantId, variantId);
    assert.equal(storedItem.productId, productId);
  });

  test("updates stock atomically and rejects invalid/variant stock updates", async () => {
    const categoryId = await seedCategory("فئة المخزون");
    const productId = await createProduct(
      db,
      productInput(categoryId, { stockQuantity: 7 }),
    );

    const updated = await updateProductStock(db, productId, 21);
    assert.equal(updated.stockQuantity, 21);

    await assert.rejects(
      () =>
        db
          .update(schema.products)
          .set({ stockQuantity: -1 })
          .where(eq(schema.products.id, productId)),
      (error: unknown) => {
        const cause = (error as { cause?: unknown }).cause;
        return /negative/i.test(
          `${String(error)} ${cause ? String(cause) : ""}`,
        );
      },
    );

    const variantProductId = await createProduct(
      db,
      productInput(categoryId, {
        variants: [
          {
            name: "اللون",
            value: "أخضر",
            sku: "",
            price: null,
            stock: 2,
            isActive: true,
          },
        ],
      }),
    );

    await assert.rejects(
      () => updateProductStock(db, variantProductId, 5),
      AdminValidationError,
    );
  });

  test("duplicates a product with a unique slug and no conflicting SKU", async () => {
    const categoryId = await seedCategory("فئة النسخ");
    const productId = await createProduct(
      db,
      productInput(categoryId, {
        sku: unique("SKU"),
        images: [
          {
            url: "/images/shared.jpg",
            storageKey: "products/shared.jpg",
            alt: "مشتركة",
          },
        ],
      }),
    );

    const copyId = await duplicateProduct(db, productId);
    assert.notEqual(copyId, productId);

    const copy = await getAdminProductDetail(db, copyId);
    const original = await getAdminProductDetail(db, productId);
    assert.ok(copy && original);
    assert.equal(copy.sku, "");
    assert.match(copy.slug, /-copy/);
    assert.equal(copy.images.length, 1);
    assert.equal(copy.images[0].storageKey, "products/shared.jpg");
  });

  test("deletes a product while preserving denormalized order history", async () => {
    const categoryId = await seedCategory("فئة الحذف");
    const productId = await createProduct(
      db,
      productInput(categoryId, {
        images: [
          {
            url: "/api/images/products/delete-me.png",
            storageKey: "products/delete-me.png",
            alt: "للحذف",
          },
        ],
        variants: [
          {
            name: "الحجم",
            value: "كبير",
            sku: "",
            price: null,
            stock: 1,
            isActive: true,
          },
        ],
      }),
    );

    const detail = await getAdminProductDetail(db, productId);
    assert.ok(detail);
    const variantId = detail.variants[0].id;

    const [order] = await db
      .insert(schema.orders)
      .values({
        orderNumber: unique("ORD"),
        customerName: "عميلة تاريخية",
        customerPhone: "01111111111",
        governorate: "الجيزة",
        city: "الدقي",
        address: "شارع التاريخ",
        subtotal: 5000,
        shippingFee: 0,
        discount: 0,
        total: 5000,
        paymentMethod: "cod",
        paymentStatus: "paid",
        orderStatus: "delivered",
      })
      .returning();

    const [item] = await db
      .insert(schema.orderItems)
      .values({
        orderId: order.id,
        productId,
        variantId,
        productName: detail.name,
        productImage: "/api/images/products/delete-me.png",
        sku: null,
        variantName: "الحجم: كبير",
        unitPrice: 5000,
        quantity: 1,
        total: 5000,
      })
      .returning();

    const result = await deleteProduct(db, productId);
    assert.deepEqual(result.storageKeys, ["products/delete-me.png"]);

    const [remainingProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, productId));
    assert.equal(remainingProduct, undefined);

    const [storedItem] = await db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.id, item.id));
    assert.ok(storedItem);
    assert.equal(storedItem.productId, null);
    assert.equal(storedItem.variantId, null);
    assert.equal(storedItem.productName, detail.name);
    assert.equal(storedItem.productImage, "/api/images/products/delete-me.png");
    assert.equal(storedItem.unitPrice, 5000);
  });
});
