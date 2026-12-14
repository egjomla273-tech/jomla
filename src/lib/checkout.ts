import { z } from "zod";
import { governorates } from "@/data/settings";
import type { WhatsAppOrderInfo } from "@/lib/whatsapp";
import type {
  OrderStatus,
  OrderTimelineStep,
  TrackedOrder,
} from "@/types";

export const LAST_ORDER_STORAGE_KEY = "jomla.lastOrder.v2";
export const LAST_ORDER_EVENT = "jomla:last-order";

export type LastOrderReference = {
  orderNumber: string;
  phone: string;
  whatsappUrl?: string | null;
  createdAt?: string;
};

export function normalizePhone(value: string) {
  return value
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\s\-()]/g, "");
}

/** Normalizes Egyptian mobile numbers to the local 01xxxxxxxxx form. */
export function normalizeEgyptianPhone(value: string) {
  let phone = normalizePhone(value);
  if (phone.startsWith("+20")) phone = `0${phone.slice(3)}`;
  else if (phone.startsWith("0020")) phone = `0${phone.slice(4)}`;
  else if (phone.startsWith("20") && phone.length === 12) {
    phone = `0${phone.slice(2)}`;
  }
  return phone;
}

export function isValidEgyptianPhone(value: string) {
  return /^01[0125]\d{8}$/.test(normalizeEgyptianPhone(value));
}

export const checkoutSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "اكتبي اسمك بالكامل (٣ حروف على الأقل)")
    .max(80, "الاسم طويل أوي"),
  phone: z
    .string()
    .trim()
    .min(1, "رقم الموبايل مطلوب")
    .superRefine((value, ctx) => {
      if (!isValidEgyptianPhone(value)) {
        ctx.addIssue({
          code: "custom",
          message: "أدخلي رقم موبايل مصري صحيح، مثل 01012345678",
        });
      }
    }),
  governorate: z.enum(
    governorates as unknown as [string, ...string[]],
    "اختاري المحافظة",
  ),
  city: z
    .string()
    .trim()
    .min(2, "اكتبي المدينة أو المنطقة")
    .max(80, "اسم المدينة طويل أوي"),
  area: z
    .string()
    .trim()
    .min(2, "حددي المنطقة أو الحي")
    .max(80, "اسم المنطقة طويل أوي")
    .optional(),
  address: z
    .string()
    .trim()
    .min(10, "اكتبي العنوان بالتفصيل (الحي، الشارع، رقم المبنى)")
    .max(300, "العنوان طويل أوي"),
  email: z
    .string()
    .trim()
    .email("أدخلي عنوان بريد إلكتروني صحيح")
    .optional()
    .nullable(),
  notes: z.string().trim().max(500, "الملاحظات طويلة أوي").optional(),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export const orderStatusConfig: Record<
  OrderStatus,
  { label: string; description: string; tone: string }
> = {
  pending_whatsapp: {
    label: "مستني إرسال واتساب",
    description: "سجلنا طلبك — ابعته على واتساب عشان يتأكد",
    tone: "bg-butter text-plum",
  },
  pending: {
    label: "قيد المراجعة",
    description: "استلمنا طلبك وهنأكده معاك بالتليفون",
    tone: "bg-butter text-plum",
  },
  confirmed: {
    label: "اتأكد",
    description: "أكدنا طلبك وبدأنا نجهزه",
    tone: "bg-sage/40 text-plum",
  },
  processing: {
    label: "قيد التجهيز",
    description: "بنغلّف قطعك بعناية",
    tone: "bg-lavender text-plum",
  },
  shipped: {
    label: "اتشحن",
    description: "طلبك في السكة إليك",
    tone: "bg-pink text-plum",
  },
  delivered: {
    label: "اتسلم",
    description: "وصل طلبك — يارب يعجبك",
    tone: "bg-plum text-cream",
  },
  cancelled: {
    label: "ملغي",
    description: "الطلب ده اتلغى",
    tone: "bg-plum/10 text-muted",
  },
};

export const activeOrderStatuses: OrderStatus[] = [
  "pending_whatsapp",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

export const orderStatusSteps = activeOrderStatuses.map(
  (status) => orderStatusConfig[status],
);

export const orderStatusOptions: Array<{ value: OrderStatus; label: string }> = (
  [...activeOrderStatuses, "cancelled"] as OrderStatus[]
).map((status) => ({
  value: status,
  label: orderStatusConfig[status].label,
}));

export function getOrderStatusLabel(status: OrderStatus) {
  return orderStatusConfig[status]?.label ?? status;
}

export function getOrderStatusIndex(status: OrderStatus) {
  if (status === "cancelled") return -1;
  // Legacy orders used `pending` before WhatsApp ordering was introduced.
  if (status === "pending") return 0;
  const index = activeOrderStatuses.indexOf(status);
  return index === -1 ? 0 : index;
}

export function buildOrderTimeline(
  status: OrderStatus,
  createdAt: string,
  history: Array<{ status: string; date: string }> = [],
): OrderTimelineStep[] {
  const currentIndex = getOrderStatusIndex(status);

  if (status === "cancelled") {
    return [
      {
        status: "cancelled",
        label: orderStatusConfig.cancelled.label,
        description: orderStatusConfig.cancelled.description,
        date: history.find((item) => item.status === "cancelled")?.date,
      },
    ];
  }

  return activeOrderStatuses.map((stepStatus, index) => {
    // Legacy orders were created with `pending` before WhatsApp ordering.
    const step =
      status === "pending" && index === 0
        ? orderStatusConfig.pending
        : orderStatusConfig[stepStatus];
    const matched = history.find(
      (item) =>
        item.status === stepStatus ||
        (status === "pending" && index === 0 && item.status === "pending"),
    );

    return {
      status: stepStatus,
      label: step.label,
      description: step.description,
      date:
        matched?.date ??
        (index <= currentIndex && index === 0 ? createdAt : undefined),
    };
  });
}

export function formatOrderDate(value: string) {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export function saveLastOrder(reference: LastOrderReference) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      LAST_ORDER_STORAGE_KEY,
      JSON.stringify(reference),
    );
    window.dispatchEvent(new Event(LAST_ORDER_EVENT));
  } catch {
    // Storing the reference is optional.
  }
}

export function readLastOrder(): LastOrderReference | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastOrderReference;
    if (!parsed?.orderNumber || !parsed.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

export type CreateOrderResponse = {
  order: TrackedOrder;
  whatsapp: WhatsAppOrderInfo;
};

export type OrderSummary = Pick<
  TrackedOrder,
  | "orderNumber"
  | "createdAt"
  | "status"
  | "paymentStatus"
  | "total"
  | "customer"
  | "lines"
>;

export type CheckoutApiCustomer = {
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  area: string | null;
  address: string;
  email: string | null;
  notes: string | null;
};
