export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  longDescription: string;
  image: string;
  alt: string;
  banner?: string;
  productCount: number;
  href: string;
  isActive?: boolean;
  homeFeatured?: boolean;
};

export type ProductOptionValue = {
  id: string;
  label: string;
  hex?: string;
};

export type ProductOption = {
  id: string;
  name: string;
  values: ProductOptionValue[];
};

export type ProductVariant = {
  id: string;
  options: Record<string, string>;
  stock: number;
  price?: number;
  label?: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName?: string;
  categoryHref?: string;
  price: number;
  oldPrice?: number;
  images: string[];
  alt: string;
  description: string;
  details: string[];
  badge?: string;
  rating?: number;
  reviewCount?: number;
  options?: ProductOption[];
  variants?: ProductVariant[];
  stock: number;
  sku?: string;
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  tags?: string[];
  createdAt?: string;
};

export type GalleryImage = {
  id: string;
  src: string;
  alt: string;
  caption: string;
};

export type NavLink = {
  label: string;
  href: string;
};

export type FooterColumn = {
  title: string;
  links: NavLink[];
};

export type CartLine = {
  productId: string;
  variantId: string | null;
  quantity: number;
};

export type CartItem = {
  key: string;
  product: Product;
  variant: ProductVariant | null;
  variantLabel: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  maxStock: number;
};

export type CartIssueCode =
  | "product_missing"
  | "product_inactive"
  | "category_inactive"
  | "variant_required"
  | "variant_invalid"
  | "variant_inactive"
  | "out_of_stock"
  | "variant_out_of_stock"
  | "quantity_adjusted";

export type CartIssue = {
  key: string;
  productId: string;
  variantId: string | null;
  productName: string | null;
  code: CartIssueCode;
  message: string;
};

export type CartResolution = {
  items: CartItem[];
  issues: CartIssue[];
  lines: CartLine[];
};

export type CheckoutCustomer = {
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  area?: string | null;
  address: string;
  email?: string | null;
  notes?: string;
};

export type OrderStatus =
  | "pending_whatsapp"
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "unpaid" | "paid" | "refunded";

export type OrderLine = {
  productId: string;
  name: string;
  image: string;
  alt: string;
  variantLabel: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type OrderTimelineStep = {
  status: OrderStatus;
  label: string;
  description: string;
  date?: string;
};

export type TrackedOrder = {
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  customer: CheckoutCustomer;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode?: string | null;
  paymentMethod: "cod";
  estimatedDelivery: string;
  timeline: OrderTimelineStep[];
};

/** @deprecated Demo-only order shape kept for the disabled tracking UI. */
export type MockOrder = TrackedOrder;

export type StorefrontSettings = {
  storeName: string;
  announcement: string;
  announcementNote: string;
  currency: string;
  shippingEstimate: string;
  freeShippingThreshold: number;
  flatShippingFee: number;
  returnsDays: number;
  codLabel: string;
  codDescription: string;
  supportResponseTime: string;
  contactEmail: string;
  contactPhone: string;
  contactLocation: string;
  contactHours: string;
  whatsapp: string;
  heroEyebrow: string;
  heroTitle: string;
  heroHighlight: string;
  heroDescription: string;
  heroImage: string;
  heroPrimaryLabel: string;
  heroPrimaryHref: string;
  heroSecondaryLabel: string;
  heroSecondaryHref: string;
  promoEyebrow: string;
  promoTitle: string;
  promoHighlight: string;
  promoDescription: string;
  promoImage: string;
  promoPrimaryLabel: string;
  promoPrimaryHref: string;
  promoNote: string;
  galleryImages: GalleryImage[];
  featuredCategorySlugs: string[];
};
