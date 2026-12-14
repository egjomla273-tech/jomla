import { fromPiastres, formatPrice } from "@/lib/utils";
import type { TrackedOrder } from "@/types";

export const WHATSAPP_STORE_PHONE_ENV = "WHATSAPP_STORE_PHONE";

export const WHATSAPP_PHONE_NOT_CONFIGURED =
  "رقم واتساب المتجر غير مضبوط. طلبك محفوظ وتقدري تتواصلي مع المتجر لإتمامه.";

export const WHATSAPP_PHONE_INVALID =
  "رقم واتساب المتجر مش صالح. طلبك محفوظ وتقدري تتواصلي مع المتجر لإتمامه.";

/**
 * wa.me accepts an international phone number made only of digits, without a
 * leading `+`, spaces, or separators. Local numbers with a trunk `0` are not
 * valid because the country code is required.
 */
export function normalizeWhatsAppPhone(
  value: string | null | undefined,
): string | null {
  if (!value) return null;

  let digits = value.trim().replace(/^\+/, "").replace(/[\s\-().]/g, "");

  if (digits.startsWith("00")) digits = digits.slice(2);
  if (!/^\d{8,15}$/.test(digits)) return null;
  if (digits.startsWith("0")) return null;

  return digits;
}

export function isValidWhatsAppPhone(value: string | null | undefined) {
  return normalizeWhatsAppPhone(value) !== null;
}

function formatLinePrice(piastres: number) {
  return formatPrice(fromPiastres(piastres));
}

export type WhatsAppOrderMessageOptions = {
  storeName?: string;
};

/** Builds the customer-facing order summary sent to the store on WhatsApp. */
export function buildWhatsAppOrderMessage(
  order: TrackedOrder,
  options: WhatsAppOrderMessageOptions = {},
) {
  const customer = order.customer;
  const lines: string[] = [];

  lines.push(
    options.storeName
      ? `طلب جديد من ${options.storeName}`
      : "طلب جديد من المتجر",
  );
  lines.push("");
  lines.push(`رقم الطلب: ${order.orderNumber}`);
  lines.push(`اسم العميل: ${customer.fullName}`);
  lines.push(`رقم الهاتف: ${customer.phone}`);
  lines.push("");
  lines.push("بيانات التوصيل:");
  lines.push(`المحافظة: ${customer.governorate}`);
  if (customer.area) lines.push(`المنطقة: ${customer.area}`);
  lines.push(`المدينة: ${customer.city}`);
  lines.push(`العنوان: ${customer.address}`);
  lines.push("");
  lines.push("المنتجات:");

  for (const line of order.lines) {
    const variant = line.variantLabel ? ` - ${line.variantLabel}` : "";
    lines.push(
      `• ${line.name}${variant} × ${line.quantity} — ${formatLinePrice(
        line.unitPrice * line.quantity,
      )}`,
    );
    lines.push(`  سعر الوحدة: ${formatLinePrice(line.unitPrice)}`);
  }

  lines.push("");
  lines.push(`المجموع الفرعي: ${formatLinePrice(order.subtotal)}`);

  if (order.discount > 0) {
    const coupon = order.couponCode ? ` (كود ${order.couponCode})` : "";
    lines.push(`الخصم${coupon}: -${formatLinePrice(order.discount)}`);
  }

  lines.push(
    `الشحن: ${
      order.shipping === 0 ? "مجاني" : formatLinePrice(order.shipping)
    }`,
  );
  lines.push(`الإجمالي النهائي: ${formatLinePrice(order.total)}`);
  lines.push("طريقة الدفع: الدفع عند الاستلام (COD)");

  if (customer.notes?.trim()) {
    lines.push("");
    lines.push(`ملاحظات العميل: ${customer.notes.trim()}`);
  }

  lines.push("");
  lines.push("أرسل الرسالة دي لتأكيد الطلب.");

  return lines.join("\n");
}

export function buildWhatsAppOrderUrl(phone: string, message: string) {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export type WhatsAppOrderInfo = {
  available: boolean;
  phone: string | null;
  url: string | null;
  message: string;
  error: string | null;
};

export function buildWhatsAppOrderInfo(
  order: TrackedOrder,
  configuredPhone: string | null | undefined,
  options: WhatsAppOrderMessageOptions = {},
): WhatsAppOrderInfo {
  const message = buildWhatsAppOrderMessage(order, options);
  const phone = normalizeWhatsAppPhone(configuredPhone);

  if (!phone) {
    return {
      available: false,
      phone: null,
      url: null,
      message,
      error: configuredPhone
        ? WHATSAPP_PHONE_INVALID
        : WHATSAPP_PHONE_NOT_CONFIGURED,
    };
  }

  return {
    available: true,
    phone,
    url: buildWhatsAppOrderUrl(phone, message),
    message,
    error: null,
  };
}
