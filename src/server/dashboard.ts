import { and, desc, eq, lte, ne, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  orderItems,
  orders,
  products,
  customers,
} from "@/server/db/schema";
import { fromPiastres } from "@/lib/utils";

export async function getDashboardStats(db: Database) {
  const [revenue] = await db
    .select({
      total: sql<number>`coalesce(sum(${orders.total}), 0)`,
    })
    .from(orders)
    .where(ne(orders.orderStatus, "cancelled"));

  const [orderCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orders);

  const [pending] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orders)
    .where(eq(orders.orderStatus, "pending"));

  const [completed] = await db
    .select({ count: sql<number>`count(*)` })
    .from(orders)
    .where(eq(orders.orderStatus, "delivered"));

  const [customerCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(customers);

  const [productCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .where(eq(products.isActive, true));

  const recentOrders = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(6);

  const bestSellers = await db
    .select({
      productId: orderItems.productId,
      name: orderItems.productName,
      image: sql<string>`max(${orderItems.productImage})`,
      quantity: sql<number>`sum(${orderItems.quantity})`,
      revenue: sql<number>`sum(${orderItems.total})`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(ne(orders.orderStatus, "cancelled"))
    .groupBy(orderItems.productId, orderItems.productName)
    .orderBy(desc(sql`sum(${orderItems.quantity})`))
    .limit(5);

  const lowStock = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), lte(products.stockQuantity, 10)))
    .orderBy(products.stockQuantity)
    .limit(6);

  return {
    revenue: fromPiastres(Number(revenue?.total ?? 0)),
    totalOrders: Number(orderCount?.count ?? 0),
    pendingOrders: Number(pending?.count ?? 0),
    completedOrders: Number(completed?.count ?? 0),
    customers: Number(customerCount?.count ?? 0),
    activeProducts: Number(productCount?.count ?? 0),
    recentOrders: recentOrders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      total: fromPiastres(order.total),
      status: order.orderStatus,
      createdAt: order.createdAt.toISOString(),
    })),
    bestSellers: bestSellers.map((item) => ({
      productId: item.productId ?? "",
      name: item.name,
      image: item.image,
      quantity: Number(item.quantity),
      revenue: fromPiastres(Number(item.revenue)),
    })),
    lowStock: lowStock.map((product) => ({
      id: product.id,
      name: product.name,
      stock: product.stockQuantity,
      slug: product.slug,
    })),
  };
}
