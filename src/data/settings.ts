import type { StorefrontSettings } from "@/types";

/**
 * Fallbacks used when a setting has not been saved yet. No shipping price is
 * invented here: the fallback fee is zero and the owner configures real fees
 * from the dashboard before going live.
 */
export const defaultStorefrontSettings: StorefrontSettings = {
  storeName: "جُملة",
  announcement: "دلّعي نفسك بتفاصيل صغيرة بتفرق ✨",
  announcementNote: "الشحن بيتحسب حسب المحافظة وقت إتمام الطلب",
  currency: "ج.م",
  shippingEstimate: "٢–٤ أيام عمل",
  freeShippingThreshold: 0,
  flatShippingFee: 0,
  returnsDays: 14,
  codLabel: "الدفع عند الاستلام",
  codDescription: "ادفعي كاش عند استلام الطلب. مش بنطلب أي بيانات بنكية.",
  supportResponseTime: "خلال ٢٤ ساعة في أيام العمل",
  contactEmail: "egjomla273@gmail.com",
  contactPhone: "",
  contactLocation: "مصر",
  contactHours: "كل يوم، ٩ص — ٦م",
  whatsapp: "",
  heroEyebrow: "مجموعة ٢٠٢٦ · وصل حديثًا",
  heroTitle: "تفاصيل صغيرة،",
  heroHighlight: "تُشبهك تمامًا.",
  heroDescription:
    "من لمسة ميك أب ناعمة لإكسسوار يكمّل إطلالتك — اخترنالك قطع بتحتفل بجمالك اليومي، وتدلّعك بكل تفصيلة.",
  heroImage: "/images/hero.jpg",
  heroPrimaryLabel: "تسوّقي الجديد",
  heroPrimaryHref: "/shop?sort=newest",
  heroSecondaryLabel: "اكتشفي الفئات",
  heroSecondaryHref: "/categories",
  promoEyebrow: "عرض الأسبوع",
  promoTitle: "أسبوع العناية،",
  promoHighlight: "خصم حتى ٣٠٪",
  promoDescription:
    "على مجموعات العناية والمكياج المختارة. لأنك تستاهلي لحظة دلع كل يوم — مش بس في المناسبات.",
  promoImage: "/images/promo.jpg",
  promoPrimaryLabel: "اكتشفي العروض",
  promoPrimaryHref: "/shop?sort=discount",
  promoNote: "لفترة محدودة",
  galleryImages: [
    {
      id: "beauty-moment",
      src: "/images/gallery-1.jpg",
      alt: "تفاصيل مكياج ناعم بألوان وردية أثناء وضعه",
      caption: "لمسة وردية تبدئي بيها يومك",
    },
    {
      id: "white-dress",
      src: "/images/gallery-2.jpg",
      alt: "فتاة بفستان أبيض دانتيل على سلالم بيضاء",
      caption: "خفّة الصيف في تفصيلة",
    },
    {
      id: "gold-details",
      src: "/images/gallery-3.jpg",
      alt: "تفاصيل ذهبية صغيرة على معصم أنيق",
      caption: "لمعة ذهبية هادية",
    },
    {
      id: "soft-light",
      src: "/images/gallery-5.jpg",
      alt: "إضاءة دافئة على تفاصيل تجميل",
      caption: "ضوء دافئ، ومزاج أدفى",
    },
    {
      id: "rose-mood",
      src: "/images/gallery-rose.jpg",
      alt: "تفاصيل وردية ناعمة",
      caption: "وردي على ذوقك",
    },
  ],
  featuredCategorySlugs: ["makeup", "accessories", "hair", "bags"],
};

export const governorates = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "الدقهلية",
  "البحر الأحمر",
  "البحيرة",
  "الفيوم",
  "الغربية",
  "الإسماعيلية",
  "المنوفية",
  "المنيا",
  "القليوبية",
  "الوادي الجديد",
  "السويس",
  "أسوان",
  "أسيوط",
  "بني سويف",
  "بورسعيد",
  "دمياط",
  "جنوب سيناء",
  "كفر الشيخ",
  "مطروح",
  "الأقصر",
  "قنا",
  "شمال سيناء",
  "الشرقية",
  "سوهاج",
] as const;

export type Governorate = (typeof governorates)[number];
