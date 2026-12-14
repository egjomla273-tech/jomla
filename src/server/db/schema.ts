import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
};

export const admins = sqliteTable(
  "admins",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["owner", "manager"] })
      .notNull()
      .default("manager"),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("admins_email_unique").on(sql`lower(${table.email})`),
  ],
);

export const customers = sqliteTable(
  "customers",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    ...timestamps,
  },
  (table) => [uniqueIndex("customers_phone_unique").on(table.phone)],
);

export const categories = sqliteTable(
  "categories",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    image: text("image"),
    imageAlt: text("image_alt").notNull().default(""),
    imageStorageKey: text("image_storage_key"),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("categories_slug_unique").on(table.slug),
    index("categories_active_sort_idx").on(table.isActive, table.sortOrder),
  ],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    details: text("details", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    sku: text("sku"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    isFeatured: integer("is_featured", { mode: "boolean" })
      .notNull()
      .default(false),
    isBestSeller: integer("is_best_seller", { mode: "boolean" })
      .notNull()
      .default(false),
    isNewArrival: integer("is_new_arrival", { mode: "boolean" })
      .notNull()
      .default(false),
    rating: integer("rating_x10").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    badge: text("badge"),
    tags: text("tags", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("products_slug_unique").on(table.slug),
    uniqueIndex("products_sku_unique").on(table.sku),
    index("products_category_idx").on(table.categoryId),
    index("products_active_featured_idx").on(
      table.isActive,
      table.isFeatured,
    ),
    index("products_active_best_idx").on(table.isActive, table.isBestSeller),
    index("products_created_idx").on(table.createdAt),
  ],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    storageKey: text("storage_key"),
    altText: text("alt_text").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("product_images_product_idx").on(table.productId, table.sortOrder),
  ],
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    value: text("value").notNull(),
    sku: text("sku"),
    price: integer("price"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("variants_product_name_value_unique").on(
      table.productId,
      table.name,
      table.value,
    ),
    index("variants_product_idx").on(table.productId),
  ],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderNumber: text("order_number").notNull(),
    idempotencyKey: text("idempotency_key"),
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    governorate: text("governorate").notNull(),
    city: text("city").notNull(),
    area: text("area"),
    address: text("address").notNull(),
    notes: text("notes"),
    subtotal: integer("subtotal").notNull(),
    shippingFee: integer("shipping_fee").notNull(),
    discount: integer("discount").notNull().default(0),
    total: integer("total").notNull(),
    paymentMethod: text("payment_method").notNull().default("cod"),
    paymentStatus: text("payment_status", {
      enum: ["unpaid", "paid", "refunded"],
    })
      .notNull()
      .default("unpaid"),
    orderStatus: text("order_status", {
      enum: [
        "pending_whatsapp",
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ],
    })
      .notNull()
      .default("pending"),
    couponCode: text("coupon_code"),
    couponReserved: integer("coupon_reserved", { mode: "boolean" })
      .notNull()
      .default(false),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("orders_number_unique").on(table.orderNumber),
    uniqueIndex("orders_idempotency_unique").on(table.idempotencyKey),
    index("orders_phone_idx").on(table.customerPhone),
    index("orders_status_idx").on(table.orderStatus),
    index("orders_created_idx").on(table.createdAt),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    variantId: text("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
    }),
    productName: text("product_name").notNull(),
    productImage: text("product_image").notNull().default(""),
    sku: text("sku"),
    variantName: text("variant_name"),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    total: integer("total").notNull(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const orderStatusHistory = sqliteTable(
  "order_status_history",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    note: text("note"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("order_status_history_order_idx").on(table.orderId, table.createdAt),
  ],
);

export const coupons = sqliteTable(
  "coupons",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    code: text("code").notNull(),
    discountType: text("discount_type", { enum: ["percentage", "fixed"] })
      .notNull(),
    discountValue: integer("discount_value").notNull(),
    minimumOrderAmount: integer("minimum_order_amount").notNull().default(0),
    maximumDiscount: integer("maximum_discount"),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    reservedCount: integer("reserved_count").notNull().default(0),
    startsAt: integer("starts_at", { mode: "timestamp" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("coupons_code_unique").on(sql`upper(${table.code})`),
    index("coupons_active_idx").on(table.isActive),
  ],
);

export const shippingZones = sqliteTable(
  "shipping_zones",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    governorates: text("governorates", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    shippingFee: integer("shipping_fee").notNull().default(0),
    freeShippingThreshold: integer("free_shipping_threshold"),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    ...timestamps,
  },
  (table) => [index("shipping_zones_active_idx").on(table.isActive)],
);

export const storeSettings = sqliteTable(
  "store_settings",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    key: text("key").notNull(),
    value: text("value").notNull().default(""),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [uniqueIndex("store_settings_key_unique").on(table.key)],
);

export const newsletterSubscribers = sqliteTable(
  "newsletter_subscribers",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    email: text("email").notNull(),
    source: text("source").notNull().default("footer"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("newsletter_email_unique").on(sql`lower(${table.email})`),
    index("newsletter_created_idx").on(table.createdAt),
  ],
);

export const rateLimits = sqliteTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(0),
    resetAt: integer("reset_at").notNull(),
  },
  (table) => [index("rate_limits_reset_idx").on(table.resetAt)],
);

export type AdminRecord = typeof admins.$inferSelect;
export type CategoryRecord = typeof categories.$inferSelect;
export type ProductRecord = typeof products.$inferSelect;
export type ProductImageRecord = typeof productImages.$inferSelect;
export type ProductVariantRecord = typeof productVariants.$inferSelect;
export type OrderRecord = typeof orders.$inferSelect;
export type OrderItemRecord = typeof orderItems.$inferSelect;
export type CouponRecord = typeof coupons.$inferSelect;
export type ShippingZoneRecord = typeof shippingZones.$inferSelect;
export type NewsletterSubscriberRecord =
  typeof newsletterSubscribers.$inferSelect;
export type CustomerRecord = typeof customers.$inferSelect;
export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
