import { z } from "zod";

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "اكتبي اسمك (حرفين على الأقل)")
    .max(80, "الاسم طويل أوي"),
  email: z
    .string()
    .trim()
    .email("أدخلي بريد إلكتروني صحيح")
    .max(160),
  phone: z
    .string()
    .trim()
    .max(25, "رقم الهاتف طويل أوي")
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .trim()
    .min(3, "اكتبي موضوع الرسالة")
    .max(120, "الموضوع طويل أوي"),
  message: z
    .string()
    .trim()
    .min(10, "اكتبي تفاصيل الرسالة (١٠ حروف على الأقل)")
    .max(2000, "الرسالة طويلة أوي"),
});

export type ContactValues = z.infer<typeof contactSchema>;

export function buildContactWhatsAppUrl(
  phone: string,
  values: ContactValues,
) {
  const text = [
    `الاسم: ${values.name}`,
    `البريد: ${values.email}`,
    values.phone ? `الهاتف: ${values.phone}` : null,
    `الموضوع: ${values.subject}`,
    `الرسالة: ${values.message}`,
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .email("أدخلي بريد إلكتروني صحيح")
    .max(160, "البريد الإلكتروني طويل أوي"),
});
