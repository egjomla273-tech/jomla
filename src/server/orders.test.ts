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
import {
  CheckoutError,
  createOrder,
  trackOrder,
  validateCouponCode,
} from "@/server/orders";
import {
  confirmAdminOrder,
  rejectAdminOrder,
} from "@/server/admin-orders";
import { quoteShipping } from "@/server/shipping";
import {
  getProductById,
  getProductBySlug,
  listProducts,
} from "@/server/catalog";
import { verifySameOrigin } from "@/server/admin-http";
import {
  buildWhatsAppOrderInfo,
  buildWhatsAppOrderUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { AdminValidationError } from "@/server/admin-catalog";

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
      name: "منتج اختبار",
      slug: unique("product"),
      description: "",
      price: 25000,
      stockQuantity: 10,
      isActive: true,
      ...overrides,
    })
    .returning();
  return row;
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
      value: unique("وردي"),
      price: 30000,
      stockQuantity: 5,
      isActive: true,
      ...overrides,
    })
    .returning();
  return row;
}

async function seedShippingZone(
  overrides: Partial<typeof schema.shippingZones.$inferInsert> = {},
) {
  const [row] = await db
    .insert(schema.shippingZones)
    .values({
      name: unique("القاهرة الكبرى"),
      governorates: ["القاهرة", "الجيزة"],
      shippingFee: 5000,
      freeShippingThreshold: 100000,
      isActive: true,
      ...overrides,
    })
    .returning();
  return row;
}

async function seedCoupon(
  overrides: Partial<typeof schema.coupons.$inferInsert> = {},
) {
  const [row] = await db
    .insert(schema.coupons)
    .values({
      code: unique("SAVE10").toUpperCase(),
      discountType: "percentage",
      discountValue: 10,
      minimumOrderAmount: 0,
      maximumDiscount: null,
      usageLimit: null,
      usedCount: 0,
      isActive: true,
      ...overrides,
    })
    .returning();
  return row;
}

async function setWhatsAppSetting(value: string) {
  await db
    .insert(schema.storeSettings)
    .values({ key: "whatsapp", value })
    .onConflictDoUpdate({
      target: schema.storeSettings.key,
      set: { value, updatedAt: new Date() },
    });
}

describe("checkout, orders, inventory, and security against D1", () => {
  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "jomla-orders-test-"));
    miniflare = new Miniflare(
      convertV4MiniflareOptions({
        modules: true,
        script:
          "export default { fetch() { return new Response('ok'); } }",
        d1Databases: { DB: "jomla-orders-test-db" },
        d1Persist: tempDir,
      }),
    );

    const d1 = await miniflare.getD1Database("DB");
    await applyMigrations(d1);
    db = drizzle(d1, { schema });
    await seedShippingZone();
    await setWhatsAppSetting("201012345678");
  });

  after(async () => {
    await miniflare.dispose();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test("creates a pending WhatsApp order with snapshots and no stock deduction", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, {
      name: "روج مخملي",
      price: 20000,
      stockQuantity: 8,
    });
    const coupon = await seedCoupon({
      discountType: "percentage",
      discountValue: 10,
    });

    const created = await createOrder(db, {
      customer: {
        fullName: "سارة أحمد",
        phone: "+201012345678",
        governorate: "القاهرة",
        city: "مدينة نصر",
        area: "الحي العاشر",
        address: "شارع عباس العقاد، عمارة ١٢، الدور الثالث",
        notes: "الاتصال قبل الوصول",
      },
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      couponCode: coupon.code,
      idempotencyKey: unique("idem"),
    });

    const { order, whatsapp } = created;
    assert.match(order.orderNumber, /^JML-\d{4}-[A-Z0-9]{6}$/);
    assert.equal(order.customer.phone, "01012345678");
    assert.equal(order.customer.area, "الحي العاشر");
    assert.equal(order.customer.notes, "الاتصال قبل الوصول");
    assert.equal(order.subtotal, 40000);
    assert.equal(order.discount, 4000);
    assert.equal(order.shipping, 5000);
    assert.equal(order.total, 41000);
    assert.equal(order.paymentMethod, "cod");
    assert.equal(order.paymentStatus, "unpaid");
    assert.equal(order.status, "pending_whatsapp");
    assert.equal(order.lines.length, 1);
    assert.equal(order.lines[0].name, "روج مخملي");
    assert.equal(order.lines[0].unitPrice, 20000);
    assert.equal(order.lines[0].quantity, 2);

    assert.equal(whatsapp.available, true);
    assert.equal(whatsapp.phone, "201012345678");
    assert.match(whatsapp.url ?? "", /^https:\/\/wa\.me\/201012345678\?text=/);
    assert.match(whatsapp.message, new RegExp(order.orderNumber));
    assert.match(whatsapp.message, /سارة أحمد/);
    assert.match(whatsapp.message, /الحي العاشر/);
    assert.match(whatsapp.message, /روج مخملي/);
    assert.match(whatsapp.message, /الدفع عند الاستلام/);

    const [unchangedProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(unchangedProduct.stockQuantity, 8);

    const [updatedCoupon] = await db
      .select()
      .from(schema.coupons)
      .where(eq(schema.coupons.id, coupon.id));
    // Order creation reserves one use; it is consumed only on confirmation.
    assert.equal(updatedCoupon.reservedCount, 1);
    assert.equal(updatedCoupon.usedCount, 0);

    // The order must be linked to the customer row created in the same batch.
    const [storedOrder] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, created.orderId));
    assert.ok(storedOrder.customerId);
    const [storedCustomer] = await db
      .select()
      .from(schema.customers)
      .where(eq(schema.customers.id, storedOrder.customerId));
    assert.equal(storedCustomer?.phone, "01012345678");
    assert.equal(storedCustomer?.name, "سارة أحمد");

    // Confirmation is the only point that deducts stock.
    const confirmed = await confirmAdminOrder(db, created.orderId);
    assert.equal(confirmed?.status, "confirmed");

    const [updatedProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(updatedProduct.stockQuantity, 6);

    const [consumedCoupon] = await db
      .select()
      .from(schema.coupons)
      .where(eq(schema.coupons.id, coupon.id));
    assert.equal(consumedCoupon.usedCount, 1);
    assert.equal(consumedCoupon.reservedCount, 0);

    await assert.rejects(
      () => confirmAdminOrder(db, created.orderId),
      AdminValidationError,
    );
    const [stillOnce] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(stillOnce.stockQuantity, 6);
  });

  test("idempotency key prevents duplicate orders and keeps one WhatsApp link", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, {
      price: 15000,
      stockQuantity: 5,
    });
    const key = unique("idem-dup");

    const customer = {
      fullName: "مريم علي",
      phone: "01112345678",
      governorate: "القاهرة",
      city: "المعادي",
      address: "شارع ٩، عمارة ٥، شقة ٢",
    };

    const first = await createOrder(db, {
      customer,
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      idempotencyKey: key,
    });

    const second = await createOrder(db, {
      customer,
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      idempotencyKey: key,
    });

    assert.equal(first.order.orderNumber, second.order.orderNumber);
    assert.equal(first.whatsapp.url, second.whatsapp.url);

    const rows = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.idempotencyKey, key));
    assert.equal(rows.length, 1);

    const [unchangedProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(unchangedProduct.stockQuantity, 5);

    // Reopening WhatsApp for the same order does not create a new order.
    const reopened = await createOrder(db, {
      customer,
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      idempotencyKey: key,
    });
    assert.equal(reopened.order.orderNumber, first.order.orderNumber);
    const reopenedRows = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.idempotencyKey, key));
    assert.equal(reopenedRows.length, 1);
  });

  test("prevents overselling when two pending orders are confirmed concurrently", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, {
      price: 10000,
      stockQuantity: 2,
    });

    const first = await createOrder(db, {
      customer: {
        fullName: "عميلة ١",
        phone: "01000000001",
        governorate: "القاهرة",
        city: "المعادي",
        address: "شارع ١، عمارة ١، شقة ١",
      },
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      idempotencyKey: unique("conc-1"),
    });

    const second = await createOrder(db, {
      customer: {
        fullName: "عميلة ٢",
        phone: "01000000002",
        governorate: "القاهرة",
        city: "المعادي",
        address: "شارع ٢، عمارة ٢، شقة ٢",
      },
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      idempotencyKey: unique("conc-2"),
    });

    // Both orders can be registered; inventory is untouched until confirmation.
    const [beforeConfirm] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(beforeConfirm.stockQuantity, 2);

    const results = await Promise.allSettled([
      confirmAdminOrder(db, first.orderId),
      confirmAdminOrder(db, second.orderId),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    const [updatedProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(updatedProduct.stockQuantity, 0);
  });

  test("rejects confirmation when stock is insufficient without partial deduction", async () => {
    const categoryId = await seedCategory();
    const firstProduct = await seedProduct(categoryId, {
      price: 10000,
      stockQuantity: 5,
    });
    const secondProduct = await seedProduct(categoryId, {
      price: 12000,
      stockQuantity: 1,
    });

    const created = await createOrder(db, {
      customer: {
        fullName: "هبة سامي",
        phone: "01055556666",
        governorate: "القاهرة",
        city: "شبرا",
        address: "شارع الترعة، عمارة ٣، شقة ٧",
      },
      items: [
        { productId: firstProduct.id, variantId: null, quantity: 2 },
        { productId: secondProduct.id, variantId: null, quantity: 1 },
      ],
      idempotencyKey: unique("insufficient"),
    });

    // Another order consumes the second product after the first order is placed.
    await db
      .update(schema.products)
      .set({ stockQuantity: 0 })
      .where(eq(schema.products.id, secondProduct.id));

    await assert.rejects(
      () => confirmAdminOrder(db, created.orderId),
      AdminValidationError,
    );

    const [firstAfter] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, firstProduct.id));
    const [secondAfter] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, secondProduct.id));
    assert.equal(firstAfter.stockQuantity, 5);
    assert.equal(secondAfter.stockQuantity, 0);

    const [orderAfter] = await db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, created.orderId));
    assert.equal(orderAfter.orderStatus, "pending_whatsapp");
  });

  test("rejecting a pending order leaves stock untouched", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, {
      price: 9000,
      stockQuantity: 4,
    });

    const created = await createOrder(db, {
      customer: {
        fullName: "منى فؤاد",
        phone: "01277778888",
        governorate: "القاهرة",
        city: "المقطم",
        address: "شارع ٩، عمارة ٤، شقة ٣",
      },
      items: [{ productId: product.id, variantId: null, quantity: 2 }],
      idempotencyKey: unique("reject"),
    });

    const rejected = await rejectAdminOrder(
      db,
      created.orderId,
      "العميل لم يرسل الطلب عبر واتساب",
    );
    assert.equal(rejected?.status, "cancelled");
    assert.match(
      rejected?.history.at(-1)?.note ?? "",
      /لم يرسل الطلب عبر واتساب/,
    );

    const [unchangedProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(unchangedProduct.stockQuantity, 4);

    await assert.rejects(
      () => confirmAdminOrder(db, created.orderId),
      AdminValidationError,
    );
  });

  test("legacy pending orders can be confirmed without deducting stock again", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, {
      price: 11000,
      stockQuantity: 10,
    });

    const orderId = crypto.randomUUID();
    await db.insert(schema.orders).values({
      id: orderId,
      orderNumber: `JML-2601-LEGACY`,
      customerName: "عميلة قديمة",
      customerPhone: "01011112222",
      governorate: "القاهرة",
      city: "المعادي",
      address: "شارع ١٠، عمارة ٢",
      subtotal: 11000,
      shippingFee: 5000,
      discount: 0,
      total: 16000,
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      orderStatus: "pending",
    });
    await db.insert(schema.orderItems).values({
      orderId,
      productId: product.id,
      productName: "منتج قديم",
      unitPrice: 11000,
      quantity: 1,
      total: 11000,
    });

    const confirmed = await confirmAdminOrder(db, orderId);
    assert.equal(confirmed?.status, "confirmed");

    const [unchangedProduct] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, product.id));
    assert.equal(unchangedProduct.stockQuantity, 10);
  });

  test("handles a missing or invalid store WhatsApp number without losing the order", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, {
      price: 7000,
      stockQuantity: 3,
    });

    await setWhatsAppSetting("");
    try {
      const created = await createOrder(db, {
        customer: {
          fullName: "ريم خالد",
          phone: "01566667777",
          governorate: "القاهرة",
          city: "مدينة نصر",
          address: "شارع الطيران، عمارة ٢، شقة ٥",
        },
        items: [{ productId: product.id, variantId: null, quantity: 1 }],
        idempotencyKey: unique("no-whatsapp"),
      });

      assert.equal(created.order.status, "pending_whatsapp");
      assert.equal(created.whatsapp.available, false);
      assert.equal(created.whatsapp.url, null);
      assert.match(created.whatsapp.error ?? "", /غير مضبوط/);
      assert.ok(created.whatsapp.message.includes(created.order.orderNumber));
    } finally {
      await setWhatsAppSetting("201012345678");
    }
  });

  test("normalizes and encodes WhatsApp URLs", () => {
    assert.equal(normalizeWhatsAppPhone("+20 101 234 5678"), "201012345678");
    assert.equal(normalizeWhatsAppPhone("00201012345678"), "201012345678");
    assert.equal(normalizeWhatsAppPhone("01012345678"), null);
    assert.equal(normalizeWhatsAppPhone("not-a-number"), null);

    const url = buildWhatsAppOrderUrl(
      "+201012345678",
      "طلب رقم JML-123456",
    );
    assert.ok(url);
    assert.match(url, /^https:\/\/wa\.me\/201012345678\?text=/);
    assert.ok(!url.includes(" "));
    assert.ok(url.includes(encodeURIComponent("طلب رقم JML-123456")));
  });

  test("builds a complete WhatsApp message from order snapshots", () => {
    const order = {
      orderNumber: "JML-2612-ABC123",
      createdAt: "2026-12-12T10:00:00.000Z",
      status: "pending_whatsapp" as const,
      paymentStatus: "unpaid" as const,
      customer: {
        fullName: "سارة أحمد",
        phone: "01012345678",
        governorate: "القاهرة",
        city: "مدينة نصر",
        area: "الحي العاشر",
        address: "شارع عباس العقاد، عمارة ١٢",
        notes: "الاتصال قبل الوصول",
      },
      lines: [
        {
          productId: "product-1",
          name: "روج مخملي",
          image: "",
          alt: "",
          variantLabel: "اللون: وردي",
          quantity: 2,
          unitPrice: 20000,
          lineTotal: 40000,
        },
      ],
      subtotal: 40000,
      discount: 4000,
      shipping: 5000,
      total: 41000,
      couponCode: "SAVE10",
      paymentMethod: "cod" as const,
      estimatedDelivery: "",
      timeline: [],
    };

    const info = buildWhatsAppOrderInfo(order, "201012345678");
    assert.equal(info.available, true);
    assert.match(info.message, /JML-2612-ABC123/);
    assert.match(info.message, /سارة أحمد/);
    assert.match(info.message, /01012345678/);
    assert.match(info.message, /الحي العاشر/);
    assert.match(info.message, /روج مخملي - اللون: وردي × 2/);
    assert.match(info.message, /SAVE10/);
    assert.match(info.message, /الاتصال قبل الوصول/);
    assert.match(info.message, /الإجمالي النهائي/);
  });

  test("rejects products in hidden categories and missing variants", async () => {
    const hiddenCategoryId = await seedCategory("مخفي", false);
    const hiddenProduct = await seedProduct(hiddenCategoryId);

    // Hidden products and products in hidden categories must not be reachable
    // through storefront catalog helpers (direct URL, search, listings).
    assert.equal(await getProductBySlug(db, hiddenProduct.slug), null);
    assert.equal(await getProductById(db, hiddenProduct.id), null);
    const visibleProducts = await listProducts(db);
    assert.ok(!visibleProducts.some((item) => item.id === hiddenProduct.id));

    await assert.rejects(
      () =>
        createOrder(db, {
          customer: {
            fullName: "نورا حسن",
            phone: "01212345678",
            governorate: "القاهرة",
            city: "الدقي",
            address: "شارع التحرير، عمارة ١٠",
          },
          items: [{ productId: hiddenProduct.id, variantId: null, quantity: 1 }],
          idempotencyKey: unique("hidden"),
        }),
      CheckoutError,
    );

    const activeCategoryId = await seedCategory("نشط", true);
    const variantProduct = await seedProduct(activeCategoryId);
    await seedVariant(variantProduct.id, { stockQuantity: 4 });

    await assert.rejects(
      () =>
        createOrder(db, {
          customer: {
            fullName: "نورا حسن",
            phone: "01212345678",
            governorate: "القاهرة",
            city: "الدقي",
            address: "شارع التحرير، عمارة ١٠",
          },
          items: [{ productId: variantProduct.id, variantId: null, quantity: 1 }],
          idempotencyKey: unique("no-var"),
        }),
      CheckoutError,
    );
  });

  test("validates coupons and free shipping threshold", async () => {
    const expired = await seedCoupon({
      expiresAt: new Date(Date.now() - 60_000),
    });
    await assert.rejects(
      () => validateCouponCode(db, expired.code, 50000),
      CheckoutError,
    );

    const quoteFree = await quoteShipping(db, "القاهرة", 100000);
    assert.equal(quoteFree?.fee, 0);
    assert.equal(quoteFree?.freeShippingApplied, true);
  });

  test("hydrates listings larger than the D1 bound-parameter limit", async () => {
    const categoryId = await seedCategory();
    const createdIds: string[] = [];

    // D1 allows roughly 100 bound parameters per statement. Hydration must
    // chunk id lookups, otherwise catalogue pages fail once the store has more
    // than ~100 products.
    for (let index = 0; index < 95; index += 1) {
      const product = await seedProduct(categoryId);
      createdIds.push(product.id);
    }

    const listed = await listProducts(db, { limit: 500 });
    const listedIds = new Set(listed.map((product) => product.id));

    for (const id of createdIds) {
      assert.ok(listedIds.has(id), `missing product ${id} in listing`);
    }

    const sample = listed.find((product) => product.id === createdIds[0]);
    assert.ok(sample);
    assert.ok(Array.isArray(sample.images));
    assert.ok(Array.isArray(sample.variants ?? []));
  });

  test("concurrent checkouts cannot exceed a coupon usage limit", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, { stockQuantity: 20 });
    const coupon = await seedCoupon({ usageLimit: 1 });

    const buildInput = (suffix: string) => ({
      customer: {
        fullName: `عميلة ${suffix}`,
        phone: `0151234${suffix.padStart(4, "0")}`,
        governorate: "القاهرة",
        city: "المعادي",
        address: "شارع ٩، مبنى ٣",
      },
      items: [{ productId: product.id, variantId: null, quantity: 1 }],
      couponCode: coupon.code,
      idempotencyKey: unique(`coupon-race-${suffix}`),
    });

    const results = await Promise.allSettled([
      createOrder(db, buildInput("1")),
      createOrder(db, buildInput("2")),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    const [storedCoupon] = await db
      .select()
      .from(schema.coupons)
      .where(eq(schema.coupons.id, coupon.id));
    assert.equal(storedCoupon.reservedCount, 1);
    assert.equal(storedCoupon.usedCount, 0);
  });

  test("trackOrder requires matching normalized phone number", async () => {
    const categoryId = await seedCategory();
    const product = await seedProduct(categoryId, { stockQuantity: 3 });

    const created = await createOrder(db, {
      customer: {
        fullName: "هدى محمود",
        phone: "01512345678",
        governorate: "الجيزة",
        city: "المهندسين",
        address: "شارع جامعة الدول العربية، عمارة ٤",
      },
      items: [{ productId: product.id, variantId: null, quantity: 1 }],
      idempotencyKey: unique("track"),
    });

    assert.ok(created);
    const wrongPhone = await trackOrder(db, created.order.orderNumber, "01099999999");
    assert.equal(wrongPhone, null);

    const rightPhone = await trackOrder(db, created.order.orderNumber, "+201512345678");
    assert.equal(rightPhone?.orderNumber, created.order.orderNumber);
  });

  test("verifySameOrigin blocks cross-origin requests", () => {
    const crossOrigin = new Request("https://store.jomla-eg.workers.dev/api/checkout", {
      method: "POST",
      headers: {
        host: "store.jomla-eg.workers.dev",
        origin: "https://evil.example",
      },
    });
    const res = verifySameOrigin(crossOrigin);
    assert.equal(res?.status, 403);

    const sameOrigin = new Request("https://store.jomla-eg.workers.dev/api/checkout", {
      method: "POST",
      headers: {
        host: "store.jomla-eg.workers.dev",
        origin: "https://store.jomla-eg.workers.dev",
      },
    });
    assert.equal(verifySameOrigin(sameOrigin), null);
  });
});
