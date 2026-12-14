import type { FooterColumn, NavLink } from "@/types";

/**
 * Static presentation defaults. Operational values (shipping fees, contact
 * details, hero copy) live in the `store_settings` table and are editable from
 * the admin dashboard.
 */
export const storeConfig = {
  currency: "ج.م",
  returns: {
    days: 14,
  },
  payment: {
    codLabel: "الدفع عند الاستلام",
    codDescription: "ادفعي كاش عند استلام الطلب. مش بنطلب أي بيانات بنكية.",
  },
  support: {
    responseTime: "خلال ٢٤ ساعة في أيام العمل",
  },
} as const;

export const footerColumns: FooterColumn[] = [
  {
    title: "تسوّقي",
    links: [
      { label: "وصل حديثًا", href: "/shop?sort=newest" },
      { label: "كل المنتجات", href: "/shop" },
      { label: "الفئات", href: "/categories" },
      { label: "العروض", href: "/shop?sort=discount" },
      { label: "المفضلة", href: "/wishlist" },
    ],
  },
  {
    title: "نساعدك",
    links: [
      { label: "الشحن والتوصيل", href: "/shipping" },
      { label: "الإرجاع والاستبدال", href: "/returns" },
      { label: "تتبع الطلب", href: "/orders/track" },
      { label: "تواصلي معنا", href: "/contact" },
    ],
  },
  {
    title: "جُملة",
    links: [
      { label: "عن جُملة", href: "/about" },
      { label: "سياسة الخصوصية", href: "/privacy" },
      { label: "الشروط والأحكام", href: "/terms" },
      { label: "سلة التسوق", href: "/cart" },
    ],
  },
];

export const socialLinks: NavLink[] = [
  { label: "إنستغرام", href: "https://www.instagram.com/" },
  { label: "تيك توك", href: "https://www.tiktok.com/" },
];

export const contactDetails = {
  email: "egjomla273@gmail.com",
  phone: "",
  location: "مصر",
  hours: "كل يوم، ٩ص — ٦م",
  whatsapp: "",
};

export const announcement = {
  message: "✨ دلّعي نفسك بتفاصيل صغيرة بتفرق ✨",
};
