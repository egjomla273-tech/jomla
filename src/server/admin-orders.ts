import { and, asc, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  coupons,
  orderItems,
  orderStatusHistory,
  orders,
} from "@/server/db/schema";
import {
  AdminNotFoundError,
  AdminValidationError,
} from "@/server/admin-catalog";
import { fromPiastres } from "@/lib/utils";
import type { OrderStatus } from "@/types";

export const ADMIN_ORDERS_PAGE_SIZE = 20;
export const ADMIN_ORDERS_MAX_PAGE_SIZE = 50;

export type AdminOrderStatusFilter = "all" | OrderStatus;

export const adminOrderStatusFilters: Array<{
  value: AdminOrderStatusFilter;
  label: string;
}> = [
  { value: "all", label: "كل الحالات" },
  { value: "pending_whatsapp", label: "بانتظار واتساب" },
  { value: "pending", label: "قيد المراجعة (قديم)" },
  { value: "confirmed", label: "تم التأكيد" },
  { value: "processing", label: "قيد التجهيز" },
  { value: "shipped", label: "تم الشحن" },
  { value: "delivered", label: "تم التسليم" },
  { value: "cancelled", label: "ملغي" },
];

export type AdminOrderListItem = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  city: string;
  total: number;
  status: OrderStatus;
  itemCount: number;
  createdAt: string;
};

export type AdminOrderLineDto = {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  productImage: string;
  sku: string | null;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
};

export type AdminOrderHistoryDto = {
  id: string;
  status: string;
  note: string | null;
  createdAt: string;
};

export type AdminOrderDetail = AdminOrderListItem & {
  customerId: string | null;
  area: string | null;
  address: string;
  notes: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  couponCode: string | null;
  paymentMethod: string;
  paymentStatus: string;
  updatedAt: string;
  lines: AdminOrderLineDto[];
  history: AdminOrderHistoryDto[];
};

export type AdminOrderPage = {
  items: AdminOrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type ListAdminOrdersOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AdminOrderStatusFilter;
  from?: string;
  to?: string;
};

const ORDER_STATUSES: OrderStatus[] = [
  "pending_whatsapp",
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export function normalizeAdminOrderStatus(
  value: string | null | undefined,
): AdminOrderStatusFilter {
  if (value === "all" || !value) return "all";
  return ORDER_STATUSES.includes(value as OrderStatus)
    ? (value as OrderStatus)
    : "all";
}

function parseDateStart(value: string | undefined) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseDateEnd(value: string | undefined) {
  if (!value) return null;
  const date = new Date(`${value}T23:59:59.999Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildOrderFilters(options: ListAdminOrdersOptions) {
  const filters = [];
  const search = options.search?.trim();

  if (search) {
    const pattern = `%${search}%`;
    filters.push(
      or(
        like(orders.orderNumber, pattern),
        like(orders.customerName, pattern),
        like(orders.customerPhone, pattern),
      ),
    );
  }

  if (options.status && options.status !== "all") {
    filters.push(eq(orders.orderStatus, options.status));
  }

  const from = parseDateStart(options.from);
  if (from) filters.push(gte(orders.createdAt, from));

  const to = parseDateEnd(options.to);
  if (to) filters.push(lte(orders.createdAt, to));

  return filters.length ? and(...filters) : undefined;
}

export async function listAdminOrdersPage(
  db: Database,
  options: ListAdminOrdersOptions = {},
): Promise<AdminOrderPage> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.min(
    ADMIN_ORDERS_MAX_PAGE_SIZE,
    Math.max(1, Math.floor(options.pageSize ?? ADMIN_ORDERS_PAGE_SIZE)),
  );
  const where = buildOrderFilters(options);

  const [countRow, rows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(orders)
      .where(where),
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        governorate: orders.governorate,
        city: orders.city,
        total: orders.total,
        status: orders.orderStatus,
        createdAt: orders.createdAt,
        itemCount: sql<number>`(
          select count(*) from order_items
          where order_items.order_id = ${orders.id}
        )`,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const total = Number(countRow[0]?.count ?? 0);

  return {
    items: rows.map((row) => ({
      id: row.id,
      orderNumber: row.orderNumber,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      governorate: row.governorate,
      city: row.city,
      total: fromPiastres(row.total),
      status: row.status as OrderStatus,
      itemCount: Number(row.itemCount ?? 0),
      createdAt: row.createdAt.toISOString(),
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdminOrderDetail(
  db: Database,
  orderId: string,
): Promise<AdminOrderDetail | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) return null;

  const [lines, history] = await Promise.all([
    db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.productName)),
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, order.id))
      .orderBy(asc(orderStatusHistory.createdAt)),
  ]);

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    governorate: order.governorate,
    city: order.city,
    area: order.area,
    address: order.address,
    notes: order.notes,
    subtotal: fromPiastres(order.subtotal),
    discount: fromPiastres(order.discount),
    shippingFee: fromPiastres(order.shippingFee),
    total: fromPiastres(order.total),
    couponCode: order.couponCode,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    status: order.orderStatus as OrderStatus,
    itemCount: lines.length,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    lines: lines.map((line) => ({
      id: line.id,
      productId: line.productId,
      variantId: line.variantId,
      productName: line.productName,
      productImage: line.productImage,
      sku: line.sku,
      variantName: line.variantName,
      quantity: line.quantity,
      unitPrice: fromPiastres(line.unitPrice),
      total: fromPiastres(line.total),
    })),
    history: history.map((entry) => ({
      id: entry.id,
      status: entry.status,
      note: entry.note,
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}

const ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  confirmed: ["processing"],
  processing: ["shipped"],
  shipped: ["delivered"],
};

function isStockError(error: unknown) {
  let current: unknown = error;

  // Drizzle wraps D1 errors, so inspect the cause chain for the trigger abort.
  for (let depth = 0; depth < 5 && current; depth += 1) {
    const message =
      typeof current === "object" && current !== null && "message" in current
        ? String((current as { message?: unknown }).message ?? "")
        : "";

    if (
      message.includes("Insufficient stock") ||
      message.includes("stock") ||
      message.includes("ABORT") ||
      message.includes("CHECK")
    ) {
      return true;
    }

    current =
      typeof current === "object" && current !== null && "cause" in current
        ? (current as { cause?: unknown }).cause
        : null;
  }

  return false;
}

async function insertHistory(
  db: Database,
  orderId: string,
  status: OrderStatus,
  note: string,
) {
  await db.insert(orderStatusHistory).values({
    orderId,
    status,
    note,
  });
}

/**
 * Confirms a WhatsApp order. For orders in `pending_whatsapp`, the database
 * trigger `orders_confirm_stock` deducts stock inside the same conditional
 * UPDATE. If any line no longer has enough stock the trigger aborts the write,
 * so the order stays pending and no partial deduction occurs.
 *
 * Legacy `pending` orders were created by the old checkout flow, which already
 * deducted stock. They are therefore confirmed without touching inventory.
 */
export async function confirmAdminOrder(db: Database, orderId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) throw new AdminNotFoundError("الطلب مش موجود.");

  const current = order.orderStatus as OrderStatus;

  if (current === "confirmed") {
    throw new AdminValidationError("الطلب ده اتأكد بالفعل.");
  }

  if (current !== "pending_whatsapp" && current !== "pending") {
    throw new AdminValidationError(
      "مش ممكن تأكدي الطلب ده في حالته الحالية.",
    );
  }

  try {
    const statements: unknown[] = [];

    // Consume a coupon reservation in the same serialized D1 batch as the
    // confirmation. The EXISTS guard makes a repeated or concurrent confirm a
    // no-op for the coupon, so usage is never consumed twice.
    if (order.couponReserved && order.couponCode) {
      statements.push(
        db
          .update(coupons)
          .set({
            usedCount: sql`${coupons.usedCount} + 1`,
            reservedCount: sql`${coupons.reservedCount} - 1`,
          })
          .where(
            and(
              eq(coupons.code, order.couponCode),
              sql`${coupons.reservedCount} > 0`,
              sql`exists (
                select 1 from orders
                where orders.id = ${orderId}
                  and orders.order_status = ${current}
                  and orders.coupon_reserved = 1
              )`,
            ),
          ),
      );
    }

    statements.push(
      db
        .update(orders)
        .set({
          orderStatus: "confirmed",
          couponReserved: false,
          updatedAt: new Date(),
        })
        .where(and(eq(orders.id, orderId), eq(orders.orderStatus, current)))
        .returning({ id: orders.id }),
    );

    const results = await db.batch(statements as never);
    const updated = results[statements.length - 1] as Array<{ id: string }>;

    if (!Array.isArray(updated) || updated.length === 0) {
      throw new AdminValidationError(
        "الطلب اتأكد بالفعل أو حالته اتغيرت. حدّثي الصفحة.",
      );
    }

    const note =
      current === "pending_whatsapp"
        ? "اتأكد الطلب يدويًا واتخصم من المخزون"
        : "اتأكد طلب قديم (المخزون كان اتخصم وقت الإنشاء)";

    await insertHistory(db, orderId, "confirmed", note);
  } catch (error) {
    if (error instanceof AdminValidationError) throw error;
    if (isStockError(error)) {
      throw new AdminValidationError(
        "المخزون الحالي مش كفاية لتأكيد الطلب. ماتخصمش أي كمية.",
      );
    }
    throw error;
  }

  return getAdminOrderDetail(db, orderId);
}

/** Rejects a pending order without touching inventory. */
export async function rejectAdminOrder(
  db: Database,
  orderId: string,
  reason: string,
) {
  const normalizedReason = reason.trim();
  if (normalizedReason.length < 3) {
    throw new AdminValidationError("اكتبي سبب رفض الطلب.");
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) throw new AdminNotFoundError("الطلب مش موجود.");

  const current = order.orderStatus as OrderStatus;
  if (current !== "pending_whatsapp" && current !== "pending") {
    throw new AdminValidationError(
      "مش ممكن ترفضي طلب اتأكد أو اكتمل. استخدمي تغيير الحالة بدل كده.",
    );
  }

  const statements: unknown[] = [];

  // Releasing the reservation and cancelling the order happen atomically. The
  // EXISTS guard mirrors confirmation: legacy orders (`coupon_reserved = 0`)
  // and already-processed orders never change coupon history.
  if (order.couponReserved && order.couponCode) {
    statements.push(
      db
        .update(coupons)
        .set({ reservedCount: sql`${coupons.reservedCount} - 1` })
        .where(
          and(
            eq(coupons.code, order.couponCode),
            sql`${coupons.reservedCount} > 0`,
            sql`exists (
              select 1 from orders
              where orders.id = ${orderId}
                and orders.order_status = ${current}
                and orders.coupon_reserved = 1
            )`,
          ),
        ),
    );
  }

  statements.push(
    db
      .update(orders)
      .set({
        orderStatus: "cancelled",
        couponReserved: false,
        updatedAt: new Date(),
      })
      .where(and(eq(orders.id, orderId), eq(orders.orderStatus, current)))
      .returning({ id: orders.id }),
  );

  const results = await db.batch(statements as never);
  const updated = results[statements.length - 1] as Array<{ id: string }>;

  if (!Array.isArray(updated) || updated.length === 0) {
    throw new AdminValidationError(
      "حالة الطلب اتغيرت. حدّثي الصفحة وحاولي تاني.",
    );
  }

  await insertHistory(db, orderId, "cancelled", `اترفض الطلب: ${normalizedReason}`);

  return getAdminOrderDetail(db, orderId);
}

/** Advances a confirmed order through the fulfilment statuses. */
export async function updateAdminOrderStatus(
  db: Database,
  orderId: string,
  nextStatus: OrderStatus,
  note?: string,
) {
  if (nextStatus === "cancelled") {
    throw new AdminValidationError(
      "استخدمي زر رفض الطلب لإلغاء الطلبات اللي لسه ماتأكدتش.",
    );
  }

  if (nextStatus === "confirmed" || nextStatus === "pending_whatsapp") {
    throw new AdminValidationError("استخدمي زر تأكيد الطلب.");
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) throw new AdminNotFoundError("الطلب مش موجود.");

  const current = order.orderStatus as OrderStatus;
  const allowed = ALLOWED_TRANSITIONS[current] ?? [];

  if (!allowed.includes(nextStatus)) {
    throw new AdminValidationError(
      "مش ممكن ننقل الطلب للحالة دي من حالته الحالية.",
    );
  }

  const updated = await db
    .update(orders)
    .set({ orderStatus: nextStatus, updatedAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.orderStatus, current)))
    .returning({ id: orders.id });

  if (updated.length === 0) {
    throw new AdminValidationError(
      "حالة الطلب اتغيرت. حدّثي الصفحة وحاولي تاني.",
    );
  }

  await insertHistory(
    db,
    orderId,
    nextStatus,
    note?.trim() || "اتحدّثت حالة الطلب",
  );

  return getAdminOrderDetail(db, orderId);
}
