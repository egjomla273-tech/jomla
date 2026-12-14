import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { InstallDialog } from "@/components/pwa/install-dialog";
import { PwaInstallProvider } from "@/components/pwa/install-provider";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-alexandria",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://store.jomla-eg.workers.dev",
  ),
  title: {
    default: "جُملة | تفاصيل صغيرة تُشبهك",
    template: "%s | جُملة",
  },
  description:
    "جُملة — متجرك الناعم للميك آب والإكسسوارات والعناية. قطع مختارة بعناية بتفاصيل صغيرة بتعمل فرق.",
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
    description: "ميك آب، إكسسوارات، وعناية بذوق ناعم يشبهك.",
    images: ["/images/hero.jpg"],
  },
  // Web App Manifest for PWA support
  manifest: "/manifest.json",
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
        {/*
          Capture beforeinstallprompt before React hydrates. Chromium can fire
          this event very early, and losing it means the install CTA remains
          unavailable until a full reload.
        */}
        <Script
          id="jomla-pwa-prompt-capture"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
          (function () {
            if (window.__jomlaPwaPromptCaptureInstalled) return;
            window.__jomlaPwaPromptCaptureInstalled = true;
            window.__jomlaDeferredInstallPrompt = null;
            window.addEventListener("beforeinstallprompt", function (event) {
              event.preventDefault();
              window.__jomlaDeferredInstallPrompt = event;
            });
          })();
        `,
          }}
        />

        <StoreProvider>
          <PwaInstallProvider>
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
            <InstallDialog />
          </PwaInstallProvider>
        </StoreProvider>

        {/* Service Worker Registration for PWA */}
        <script async dangerouslySetInnerHTML={{
          __html: `
        (function() {
          if (!("serviceWorker" in navigator) || window.location.protocol !== "https:") {
            return;
          }

          var hadController = Boolean(navigator.serviceWorker.controller);
          var refreshing = false;

          // When an updated worker takes control, reload once so the page
          // does not keep running JavaScript chunks from an older build.
          navigator.serviceWorker.addEventListener("controllerchange", function() {
            if (!hadController || refreshing) {
              return;
            }
            refreshing = true;
            window.location.reload();
          });

          window.addEventListener("load", function() {
            navigator.serviceWorker.register("/sw.js", {
              scope: "/",
              updateViaCache: "none",
            }).then(function(registration) {
              if (registration.waiting) {
                registration.waiting.postMessage({ type: "SKIP_WAITING" });
              }

              registration.onupdatefound = function() {
                var installingWorker = registration.installing;
                if (!installingWorker) {
                  return;
                }
                installingWorker.onstatechange = function() {
                  if (
                    installingWorker.state === "installed" &&
                    navigator.serviceWorker.controller
                  ) {
                    // The new worker will claim clients on activate.
                    console.log("New version available; updating cache policy.");
                  }
                };
              };
            }).catch(function(error) {
              console.log("SW registration failed: ", error);
            });
          });
        })();
        `,
        }} />
      </body>
    </html>
  );
}
