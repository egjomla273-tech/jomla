import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-alexandria",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://jomla.store",
  ),
  title: {
    default: "جُملة | تفاصيل صغيرة تُشبهك",
    template: "%s | جُملة",
  },
  description:
    "جُملة — متجرك الناعم للميك أب والإكسسوارات والعناية. قطع مختارة بعناية بتفاصيل صغيرة بتعمل فرق.",
  applicationName: "جُملة",
  keywords: [
    "جملة",
    "متجر ميك أب",
    "إكسسوارات نسائية",
    "عطور",
    "العناية بالشعر",
    "متجر جملة",
  ],
  openGraph: {
    title: "جُملة | تفاصيل صغيرة تُشبهك",
    description:
      "ميك أب، إكسسوارات، وعناية بذوق ناعم يشبهك. اكتشفي اللي لسه وصل في جُملة.",
    locale: "ar_EG",
    type: "website",
    images: [
      {
        url: "/images/hero.jpg",
        width: 1100,
        height: 1400,
        alt: "جُملة — تفاصيل صغيرة تُشبهك",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "جُملة | تفاصيل صغيرة تُشبهك",
    description: "ميك أب، إكسسوارات، وعناية بذوق ناعم يشبهك.",
    images: ["/images/hero.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F9F4F1",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className="h-full">
      <body
        className={`${alexandria.variable} flex min-h-dvh flex-col bg-cream font-sans text-plum antialiased`}
      >
        <StoreProvider>
          <a
            href="#main-content"
            className="fixed start-4 top-4 z-[100] -translate-y-24 rounded-full bg-plum px-5 py-3 text-sm font-medium text-cream shadow-lift transition-transform focus:translate-y-0"
          >
            تخطي للمحتوى
          </a>

          <AnnouncementBar />
          <SiteHeader />

          <main id="main-content" className="flex-1">
            {children}
          </main>

          <SiteFooter />
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
