import { z } from "zod";
import { governorates } from "@/data/settings";

export const loginSchema = z.object({
  email: z.string().trim().email().min(1, "البريد الإلكتروني مطلوب"),
  password: z.string().trim().min(6, "كلمة المرور لازم تكون ٦ حروف على الأقل").max(120),
});

export const slugSchema = z
  .string()
  .trim()
  .min(2, "الرابط قصير أوي")
  .max(120, "الرابط طويل أوي")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "استخدمي حروف إنجليزي صغيرة وأرقام وشرطات بس");

const safeImageUrl = z
  .string()
  .trim()
  .min(1, "رابط الصورة مطلوب")
  .max(1000)
  .refine(
    (value) =>
      /^(https?:\/\/|\/)[^\s]+$/i.test(value) &&
      !/^data:/i.test(value) &&
      !/^javascript:/i.test(value),
    "استخدمي رابط يبدأ بـ https:// أو / بس. الصور المضمّنة مش مسموحة.",
  );

const optionalImageUrl = safeImageUrl.optional().or(z.literal(""));

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "اسم الفئة مطلوب").max(120),
  slug: slugSchema,
  description: z.string().trim().max(1000).optional().default(""),
  image: optionalImageUrl,
  imageAlt: z.string().trim().max(200).optional(),
  imageStorageKey: z.string().trim().max(500).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const productImageInputSchema = z.object({
  url: safeImageUrl,
  storageKey: z.string().trim().max(500).optional().or(z.literal("")),
  alt: z.string().trim().max(200).optional().default(""),
});

export const variantInputSchema = z.object({
  id: z.string().trim().max(64).optional().or(z.literal("")),
  name: z.string().trim().min(1, "اسم الخيار مطلوب").max(80),
  value: z.string().trim().min(1, "قيمة الخيار مطلوبة").max(80),
  sku: z.string().trim().max(80).optional().or(z.literal("")),
  price: z.number().min(0).max(10_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000).default(0),
  isActive: z.boolean().default(true),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "اسم المنتج مطلوب").max(200),
  slug: slugSchema,
  categoryId: z.string().min(1, "اختاري فئة"),
  description: z.string().trim().min(10, "الوصف قصير أوي").max(5000),
  details: z.array(z.string().trim().max(300)).max(30).default([]),
  price: z.number().min(0, "السعر مش صالح").max(10_000_000),
  compareAtPrice: z.number().min(0).max(10_000_000).nullable().optional(),
  sku: z.string().trim().max(80).optional().or(z.literal("")),
  stockQuantity: z.number().int().min(0).max(1_000_000),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  badge: z.string().trim().max(60).optional().or(z.literal("")),
  tags: z.array(z.string().trim().max(60)).max(30).default([]),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().min(0).max(1_000_000).optional(),
  images: z.array(productImageInputSchema).max(10).default([]),
  variants: z.array(variantInputSchema).max(30).default([]),
});

export const couponInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "الكود قصير أوي")
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, "الكود فيه رموز مش مسموحة"),
    discountType: z.enum(["percentage", "fixed"]),
    discountValue: z.number().min(0).max(10_000_000),
    minimumOrderAmount: z.number().min(0).max(10_000_000).default(0),
    maximumDiscount: z.number().min(0).max(10_000_000).nullable().optional(),
    usageLimit: z.number().int().min(1).max(1_000_000).nullable().optional(),
    startsAt: z.string().optional().or(z.literal("")),
    expiresAt: z.string().optional().or(z.literal("")),
    isActive: z.boolean().default(true),
  })
  .superRefine((value, ctx) => {
    if (value.discountType === "percentage" && value.discountValue > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "نسبة الخصم مش هتعدّي ١٠٠٪",
      });
    }
    if (
      value.startsAt &&
      value.expiresAt &&
      new Date(value.startsAt) > new Date(value.expiresAt)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "تاريخ الانتهاء لازم يكون بعد البداية",
      });
    }
  });

export const shippingZoneInputSchema = z.object({
  name: z.string().trim().min(2, "اسم المنطقة مطلوب").max(120),
  governorates: z
    .array(z.enum(governorates as unknown as [string, ...string[]]))
    .min(1, "اختاري محافظة واحدة على الأقل"),
  shippingFee: z.number().min(0).max(10_000_000),
  freeShippingThreshold: z
    .number()
    .min(0)
    .max(10_000_000)
    .nullable()
    .optional(),
  isActive: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type CouponInput = z.infer<typeof couponInputSchema>;
export type ShippingZoneInput = z.infer<typeof shippingZoneInputSchema>;
