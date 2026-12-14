import {
  describeVariant,
  getProductById,
} from "@/lib/catalog";
import { buildOrderTimeline } from "@/lib/checkout";
import type { MockOrder, OrderLine, OrderStatus } from "@/types";

function orderLine(
  productId: string,
  quantity: number,
  variantId?: string,
): OrderLine {
  const product = getProductById(productId);
  if (!product) {
    throw new Error(`Mock order product not found: ${productId}`);
  }

  const variant = variantId
    ? product.variants?.find((item) => item.id === variantId) ?? null
    : null;

  return {
    productId: product.id,
    name: product.name,
    image: product.images[0],
    alt: product.alt,
    variantLabel: describeVariant(product, variant),
    quantity,
    unitPrice: product.price,
    lineTotal: product.price * quantity,
  };
}

function mockOrder({
  orderNumber,
  createdAt,
  status,
  customer,
  lines,
  shipping,
}: {
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  customer: MockOrder["customer"];
  lines: OrderLine[];
  shipping: number;
}): MockOrder {
  const subtotal = lines.reduce((total, line) => {
    const product = getProductById(line.productId);
    return total + (product?.oldPrice ?? line.unitPrice) * line.quantity;
  }, 0);

  const discount = lines.reduce((total, line) => {
    const product = getProductById(line.productId);
    return total + (product?.oldPrice ? product.oldPrice - line.unitPrice : 0) * line.quantity;
  }, 0);

  const total = subtotal - discount + shipping;

  return {
    orderNumber,
    createdAt,
    status,
    customer,
    lines,
    subtotal,
    discount,
    shipping,
    total,
    paymentStatus: "unpaid",
    paymentMethod: "cod",
    estimatedDelivery: "٢–٤ أيام عمل",
    timeline: buildOrderTimeline(status, createdAt),
  };
}

export const mockOrders: MockOrder[] = [
  mockOrder({
    orderNumber: "JML-2409-1042",
    createdAt: "2026-11-28T10:30:00+02:00",
    status: "shipped",
    customer: {
      fullName: "منى حسن",
      phone: "01012345678",
      governorate: "القاهرة",
      city: "مدينة نصر",
      address: "شارع عباس العقاد، عمارة ١٢، شقة ٤",
      notes: "لو سمحتوا اتصلوا قبل الوصول",
    },
    lines: [
      orderLine("layered-necklace", 1),
      orderLine("amber-perfume", 1, "amber-perfume-50"),
      orderLine("silk-scrunchie-set", 2, "silk-scrunchie-set-rose"),
    ],
    shipping: 0,
  }),
  mockOrder({
    orderNumber: "JML-2411-3061",
    createdAt: "2026-12-02T18:10:00+02:00",
    status: "processing",
    customer: {
      fullName: "نورهان مصطفى",
      phone: "01098765432",
      governorate: "الجيزة",
      city: "الدقي",
      address: "شارع التحرير، عمارة ٨، الدور الثالث",
    },
    lines: [
      orderLine("gold-hoops", 1),
      orderLine("velvet-lipstick", 1, "velvet-lipstick-rose"),
    ],
    shipping: 25,
  }),
  mockOrder({
    orderNumber: "JML-2410-2087",
    createdAt: "2026-10-14T09:15:00+02:00",
    status: "delivered",
    customer: {
      fullName: "ريم الشريف",
      phone: "01234567890",
      governorate: "الإسكندرية",
      city: "سموحة",
      address: "شارع فوزي معاذ، فيلا ٢٢",
    },
    lines: [
      orderLine("rose-makeup-set", 1),
      orderLine("daily-moisturizer", 1),
    ],
    shipping: 0,
  }),
];

export const defaultMockOrder = mockOrders[0];

export function findMockOrder(orderNumber: string) {
  const normalized = orderNumber.trim().toUpperCase();
  return mockOrders.find((order) => order.orderNumber === normalized) ?? null;
}
