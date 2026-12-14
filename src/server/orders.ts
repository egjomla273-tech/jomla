import { eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/server/db";
import {
  categories,
  customers,
  orderItems,
  orderStatusHistory,
  orders,
  coupons,
  products,
  productVariants,
  type CouponRecord,
} from "@/server/db/schema";
import type {
  CheckoutCustomer,
  OrderStatus,
  PaymentStatus,
  TrackedOrder,
} from "@/types";
import { checkoutSchema, normalizeEgyptianPhone } from "@/lib/checkout";
import { fromPiastres } from "@/lib/utils";
import { buildOrderTimeline } from "@/lib/checkout";
import {
  buildWhatsAppOrderInfo,
  type WhatsAppOrderInfo,
} from "@/lib/whatsapp";
import { quoteShipping } from "@/server/shipping";
import { resolveStoreWhatsAppPhone } from "@/server/settings";

export const checkoutRequestSchema = z.object({
  customer: checkoutSchema,
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1).nullable().optional(),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .min(1, "السلة فاضية")
    .max(50, "عدد الأصناف كبير أوي"),
  couponCode: z.string().trim().max(40).optional().nullable(),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;

export class CheckoutError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CheckoutError";
    this.status = status;
  }
}

type OrderLineSnapshot = {
  productId: string | null;
  variantId: string | null;
  productName: string;
  productImage: string;
  sku: string | null;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  total: number;
};

function generateOrderNumber() {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let suffix = "";
  for (let index = 0; index < 6; index += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `JML-${year}${month}-${suffix}`;
}

async function findCoupon(db: Database, code: string) {
  const [coupon] = await db
    .select()
    .from(coupons)
    .where(sql`upper(${coupons.code}) = upper(${code})`)
    .limit(1);

  return coupon ?? null;
}

export function validateCouponForSubtotal(
  coupon: CouponRecord,
  subtotalPiastres: number,
  now = new Date(),
) {
  if (!coupon.isActive) {
    throw new CheckoutError("كود الخصم مش مفعّل");
  }
  if (coupon.startsAt && coupon.startsAt.getTime() > now.getTime()) {
    throw new CheckoutError("كود الخصم لسه مابدأش");
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < now.getTime()) {
    throw new CheckoutError("كود الخصم انتهت صلاحيته");
  }
  if (
    coupon.usageLimit !== null &&
    coupon.usedCount + coupon.reservedCount >= coupon.usageLimit
  ) {
    throw new CheckoutError("عدد استخدامات كود الخصم خلص");
  }
  if (
    coupon.minimumOrderAmount > 0 &&
    subtotalPiastres < coupon.minimumOrderAmount
  ) {
    throw new CheckoutError(
      `أقل مبلغ لاستخدام الكود هو ${fromPiastres(coupon.minimumOrderAmount)} ج.م`,
    );
  }

  let discount =
    coupon.discountType === "percentage"
      ? Math.round((subtotalPiastres * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maximumDiscount !== null) {
    discount = Math.min(discount, coupon.maximumDiscount);
  }

  return Math.max(0, Math.min(discount, subtotalPiastres));
}

export async function validateCouponCode(
  db: Database,
  code: string,
  subtotalPiastres: number,
) {
  if (!code.trim()) return null;
  const coupon = await findCoupon(db, code.trim());
  if (!coupon) {
    throw new CheckoutError("كود الخصم مش صحيح");
  }

  return {
    coupon,
    discount: validateCouponForSubtotal(coupon, subtotalPiastres),
  };
}

/** Retrieve a tracked order by its order number, including lines and history. */
async function getTrackedOrderByNumber(db: Database, orderNumber: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order) {
    return null;
  }

  const lines = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const history = await db
    .select()
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.orderId, order.id))
    .orderBy(orderStatusHistory.createdAt);

  return {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt.toISOString(),
    status: order.orderStatus as OrderStatus,
    paymentStatus: order.paymentStatus as PaymentStatus,
    customer: {
      fullName: order.customerName,
      phone: order.customerPhone,
      governorate: order.governorate,
      city: order.city,
      area: order.area ?? undefined,
      address: order.address,
      notes: order.notes ?? undefined,
    } as CheckoutCustomer,
    lines: lines.map((line) => ({
      productId: line.productId ?? "",
      name: line.productName,
      image: line.productImage,
      alt: line.productName,
      variantLabel: line.variantName,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineTotal: line.total,
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shippingFee,
    total: order.total,
    couponCode: order.couponCode ?? undefined,
    paymentMethod: order.paymentMethod as "cod",
    estimatedDelivery: "",
    timeline: buildOrderTimeline(
      order.orderStatus as OrderStatus,
      order.createdAt.toISOString(),
      history.map((h) => ({ status: h.status, date: h.createdAt.toISOString() })),
    ),
  };
}

export async function trackOrder(db: Database, orderNumber: string, phone: string) {
  const normalizedOrderNumber = orderNumber.trim().toUpperCase();
  const normalizedPhone = normalizeEgyptianPhone(phone);
  if (!normalizedOrderNumber || !normalizedPhone) {
    return null;
  }

  const order = await getTrackedOrderByNumber(db, normalizedOrderNumber);
  if (!order || order.customer.phone !== normalizedPhone) {
    return null;
  }

  return order;
}

export type CreatedOrder = {
  orderId: string;
  order: TrackedOrder;
  whatsapp: WhatsAppOrderInfo;
};

async function buildCreatedOrder(
  db: Database,
  orderId: string,
  orderNumber: string,
): Promise<CreatedOrder> {
  const order = await getTrackedOrderByNumber(db, orderNumber);
  if (!order) {
    throw new CheckoutError("معرفناش نحمّل الطلب بعد ما اتعمل", 500);
  }

  const phone = await resolveStoreWhatsAppPhone(db);

  return {
    orderId,
    order,
    whatsapp: buildWhatsAppOrderInfo(order, phone),
  };
}

export async function createOrder(
  db: Database,
  input: CheckoutRequest,
): Promise<CreatedOrder> {
  // Idempotency: return the same order and WhatsApp message for a repeated key.
  const [existing] = await db
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existing) {
    return buildCreatedOrder(db, existing.id, existing.orderNumber);
  }

  // Merge duplicate (productId, variantId) lines
  const mergedMap = new Map<string, { productId: string; variantId: string | null; quantity: number }>();
  for (const item of input.items) {
    if (!item.productId || item.productId.trim() === "") {
      throw new CheckoutError("معرف المنتج مش صالح");
    }
    const key = `${item.productId}::${item.variantId ?? ""}`;
    const existingLine = mergedMap.get(key);
    if (existingLine) {
      existingLine.quantity = Math.min(99, existingLine.quantity + item.quantity);
    } else {
      mergedMap.set(key, {
        productId: item.productId,
        variantId: item.variantId ?? null,
        quantity: item.quantity,
      });
    }
  }
  const normalizedItems = Array.from(mergedMap.values());

  // Validate all product IDs exist and are active before any inventory work
  const productIds = Array.from(
    new Set(normalizedItems.map((item) => item.productId)),
  );

  const productRows = await db
    .select()
    .from(products)
    .where(inArray(products.id, productIds));

  const productMap = new Map(productRows.map((row) => [row.id, row]));

  if (productMap.size !== productIds.length) {
    throw new CheckoutError("فيه منتج مش متوفر دلوقتي");
  }

  // Validate each line has a matching active product and active category
  const categoryIds = Array.from(
    new Set(productRows.map((row) => row.categoryId)),
  );
  const categoryRows = categoryIds.length
    ? await db
        .select()
        .from(categories)
        .where(inArray(categories.id, categoryIds))
    : [];
  const activeCategoryIds = new Set(
    categoryRows.filter((cat) => cat.isActive).map((cat) => cat.id),
  );

  for (const item of normalizedItems) {
    const product = productMap.get(item.productId);
    if (!product || !product.isActive || !activeCategoryIds.has(product.categoryId)) {
      throw new CheckoutError("فيه منتج مش متوفر دلوقتي");
    }
  }

  // Validate variants existence, activity, and ownership
  const variantRows = await db
    .select()
    .from(productVariants)
    .where(inArray(productVariants.productId, productIds));

  const variantMap = new Map(variantRows.map((row) => [row.id, row]));
  const productsWithVariants = new Set(variantRows.map((row) => row.productId));

  const lineSnapshots: OrderLineSnapshot[] = [];
  let subtotal = 0;

  for (const item of normalizedItems) {
    const product = productMap.get(item.productId)!;
    let unitPrice = product.price;
    let stockAvailable = product.stockQuantity;
    let variantName: string | null = null;
    let sku = product.sku;

    if (item.variantId) {
      const variant = variantMap.get(item.variantId);
      if (
        !variant ||
        variant.productId !== product.id ||
        !variant.isActive
      ) {
        throw new CheckoutError("الخيار المختار مش متوفر");
      }
      unitPrice = variant.price ?? product.price;
      stockAvailable = variant.stockQuantity;
      variantName = `${variant.name}: ${variant.value}`;
      sku = variant.sku ?? product.sku;
    } else if (productsWithVariants.has(product.id)) {
      throw new CheckoutError("اختاري الخيار المناسب للمنتج");
    }

    if (stockAvailable < item.quantity) {
      throw new CheckoutError(
        `الكمية المطلوبة من "${product.name}" مش متوفرة دلوقتي`,
        409,
      );
    }

    // Stock is validated now so the customer sees clear availability feedback,
    // but it is deducted only when an admin confirms the order.

    const total = unitPrice * item.quantity;
    subtotal += total;

    lineSnapshots.push({
      productId: product.id,
      variantId: item.variantId ?? null,
      productName: product.name,
      productImage: "",
      sku,
      variantName,
      unitPrice,
      quantity: item.quantity,
      total,
    });
  }

  // Attach the primary image snapshot.
  const images = await db
    .select({
      productId: products.id,
      imageUrl: sql<string>`(
        select image_url from product_images
        where product_id = ${products.id}
        order by sort_order asc limit 1
      )`,
    })
    .from(products)
    .where(inArray(products.id, productIds));

  const imageMap = new Map(images.map((row) => [row.productId, row.imageUrl]));

  for (const line of lineSnapshots) {
    if (line.productId) {
      line.productImage = imageMap.get(line.productId) ?? "";
    }
  }

  let discount = 0;
  let coupon: CouponRecord | null = null;

  if (input.couponCode?.trim()) {
    const result = await validateCouponCode(
      db,
      input.couponCode,
      subtotal,
    );
    coupon = result?.coupon ?? null;
    discount = result?.discount ?? 0;
  }

  const quote = await quoteShipping(
    db,
    input.customer.governorate,
    subtotal - discount,
  );

  if (!quote) {
    throw new CheckoutError("الشحن مش متاح للمحافظة دي دلوقتي");
  }

  const total = Math.max(0, subtotal - discount + quote.fee);

  const phone = normalizeEgyptianPhone(input.customer.phone);

  // Check if customer exists (needed for building batch statements)
  const [existingCustomer] = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, phone))
    .limit(1);

  const customerNeedsInsert = !existingCustomer;
  // Generate the id up front so the order can reference the customer row in
  // the same atomic batch. Previously new customers were created without
  // linking the order, leaving orders.customer_id null forever.
  const customerId = existingCustomer?.id ?? crypto.randomUUID();

  const orderNumber = generateOrderNumber();
  const orderId = crypto.randomUUID();

  // --- Build the full D1-atomic batch ---
  // Order creation records prices and product snapshots but intentionally does
  // NOT decrement or reserve stock. Inventory is deducted later, atomically,
  // when an admin confirms the order from the dashboard.

  const statements: unknown[] = [];

  // --- 1. Customer insert/update ---
  // This must run before the order row so the order's foreign key is valid
  // inside the same D1 batch.
  if (customerNeedsInsert) {
    statements.push(
      db.insert(customers).values({
        id: customerId,
        name: input.customer.fullName,
        phone,
        email: input.customer.email ?? null,
      })
    );
  } else {
    statements.push(
      db.update(customers).set({
        name: input.customer.fullName,
        email: input.customer.email ?? null,
        updatedAt: new Date(),
      }).where(eq(customers.id, existingCustomer!.id))
    );
  }

  // --- 2. Order insert ---
  statements.push(
    db.insert(orders).values({
      id: orderId,
      orderNumber,
      idempotencyKey: input.idempotencyKey,
      customerId,
      customerName: input.customer.fullName,
      customerPhone: phone,
      governorate: input.customer.governorate,
      city: input.customer.city,
      area: input.customer.area?.trim() || null,
      address: input.customer.address!.trim() || "",
      notes: input.customer.notes?.trim() || null,
      subtotal,
      shippingFee: quote.fee,
      discount,
      total,
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      orderStatus: "pending_whatsapp",
      couponCode: coupon?.code ?? null,
      couponReserved: coupon !== null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  );

  // --- 2. Order items insert (historical snapshots, never updated later) ---
  for (const line of lineSnapshots) {
    statements.push(
      db.insert(orderItems).values({
        orderId,
        productId: line.productId,
        variantId: line.variantId,
        productName: line.productName,
        productImage: line.productImage,
        sku: line.sku,
        variantName: line.variantName,
        unitPrice: line.unitPrice,
        quantity: line.quantity,
        total: line.total,
      })
    );
  }

  // --- 3. Order status history insert ---
  statements.push(
    db.insert(orderStatusHistory).values({
      orderId,
      status: "pending_whatsapp",
      note: "اتسجل الطلب في انتظار إرساله على واتساب",
    })
  );

  // --- 4. Coupon reservation ---
  // The final usage is consumed only when the store confirms the order.
  // `coupons_reservation_limit` aborts this batch if concurrent checkouts
  // would exceed the limit, so no order is created without a valid reservation.
  if (coupon) {
    statements.push(
      db
        .update(coupons)
        .set({ reservedCount: sql`${coupons.reservedCount} + 1` })
        .where(eq(coupons.id, coupon.id)),
    );
  }

  // --- 6. Execute the atomic batch ---
  try {
    await db.batch(statements as never);
  } catch (err) {
    const raw = (err as Error).message || "";
    if (raw.includes("Coupon usage limit reached")) {
      throw new CheckoutError(
        "كود الخصم انتهت صلاحيته. حاولي تاني من غير الكود.",
        409,
      );
    }
    if (raw.includes("idempotency") || raw.includes("UNIQUE")) {
      // A concurrent request with the same key won the race; return its order.
      const [winner] = await db
        .select()
        .from(orders)
        .where(eq(orders.idempotencyKey, input.idempotencyKey))
        .limit(1);
      if (winner) return buildCreatedOrder(db, winner.id, winner.orderNumber);
    }
    throw new CheckoutError(
      "معرفناش نسجل الطلب، جرّبي تاني",
      400,
    );
  }

  return buildCreatedOrder(db, orderId, orderNumber);
}