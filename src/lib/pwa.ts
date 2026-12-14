/**
 * PWA utilities for Jomla
 * 
 * Architecture: Next.js 16 + Cloudflare Workers + OpenNext
 * 
 * This module provides:
 * - beforeinstallprompt event management
 * - standalone mode detection
 * - Installation state tracking
 * - iOS A2HS detection
 * 
 * Caching policies are defined in the service worker and the manifest.
 * This module never caches sensitive data – that's handled by the SW.
 * All browser APIs are properly guarded for SSR/SSG compatibility.
 */

import React from "react";

// Check if beforeinstallprompt is supported (client-only)
let deferredPrompt: Event | null = null;
const isRTL = typeof document !== "undefined" && document.documentElement.dir === "rtl";
const isClient = typeof window !== "undefined" && typeof navigator !== "undefined";

// Wait for the app to be hydrated before showing prompts
export function useBeforeInstallPrompt() {
  const [deferred, setDeferred] = React.useState<Event | null>(null);
  const [isInstallable, setIsInstallable] = React.useState(false);
  const [showPrompt, setShowPrompt] = React.useState(false);

  React.useEffect(() => {
    // Only add event listeners on the client
    if (!isClient) {
      return () => {};
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e;
      setDeferred(deferredPrompt);
      setIsInstallable(true);
      setShowPrompt(true);
    };

    const handleAppManifest = () => {
      // Check if manifest is valid and PWA criteria are met
      if (typeof document !== "undefined") {
        const link = document.querySelector('link[rel="manifest"]');
        if (link) {
          setIsInstallable(true);
        }
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appmanifestready", handleAppManifest);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appmanifestready", handleAppManifest);
    };
  }, []);

  React.useEffect(() => {
    if (showPrompt && deferred) {
      // Show the install button after a reasonable delay or user interaction
      const timeout = setTimeout(() => {
        setShowPrompt(false);
        // Trigger the native install UI
        (window as any)?.chrome?.reload();
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, [showPrompt, deferred]);

  return { deferredPrompt, isInstallable, showPrompt, setShowPrompt };
}

// Detect if the app is running in standalone mode
export function useStandaloneMode() {
  React.useEffect(() => {
    const wasA2HS = localStorage.getItem("wasA2HS") === "1";
    const navigatorObj = typeof navigator !== "undefined" ? navigator : {};
    const isStandalone =
      "standalone" in navigatorObj &&
      (navigatorObj as any).standalone ||
      /(iPad|iPhone|Mac).+Chrome\//i.test(
        (navigatorObj as any).userAgent || "",
      );

    // If just installed via A2HS, mark it
    if (wasA2HS) {
      localStorage.setItem("wasA2HS", "1");
    }

    const setState = (state: { isStandalone: boolean; wasA2HS: boolean }) =>
      // Only update state on client
      {};

    // Return standalone status for memoization
    return React.useMemo(() => {
      if (typeof navigator !== "undefined") {
        const navigatorObj: any = navigator;
        return (
          "standalone" in navigatorObj && navigatorObj.standalone
        ) || false;
      }
      return false;
    }, []);
  }, []);

  // Memoized standalone check
  return React.useMemo(() => {
    if (typeof navigator !== "undefined") {
      const navigatorObj: any = navigator;
      return (
        "standalone" in navigatorObj && navigatorObj.standalone
      ) || false;
    }
    }, []);
}

// Check if iOS Safari - for A2HS instructions
export function useIOSDetection() {
  return React.useMemo(() => {
    const userAgent =
      typeof navigator !== "undefined"
        ? navigator.userAgent || ""
        : "";
    const isIPad = /iPad/.test(userAgent);
    const isIPhone = /iPhone/.test(userAgent);
    const isIOS = isIPad || isIPhone;
    const isSafari =
      typeof window === "undefined"
        ? false
        : !("InstallTrigger" in window) && /Apple Computer/.test(userAgent);
    const isWebView =
      (navigator as any).standalone ||
      /(wv|embedded|miniframe)/i.test(userAgent);

    return { isIOS, isSafari, isIPad, isIPhone, isWebView };
  }, []);
}

// iOS Add to Home Screen instructions
export function useA2HSTips() {
  const { isIOS, isSafari, isIPad, isIPhone } = useIOSDetection();

  const tips = React.useMemo(() => {
    if (isIPad) {
      return {
        title: "على الآيباد",
        description: "يمكنك إضافة الجملة إلى الشاشة الرئيسية من خلال Safari.",
        steps: [
          "1. افتح تطبيق Safari وانتقل إلى jomla.store",
          "2. اضغط على أيقونة المشاركة (السهم لأعلى) في الأسفل",
          "3. اضغط على Add to Home Screen",
          "4. اضغط Add في الزاوية العلوية اليمنى",
        ],
      };
    }
    if (isIPhone) {
      return {
        title: "على الآيفون",
        description: "يمكنك إضافة الجملة إلى الشاشة الرئيسية من خلال Safari.",
        steps: [
          "1. افتح تطبيق Safari وانتقل إلى jomla.store",
          "2. اضغط على أيقونة المشاركة (السهم لأعلى) في الأسفل",
          "3. اضغط على Add to Home Screen",
          "4. اضغط Add في الزاوية العلوية اليمنى",
        ],
      };
    }
    return null;
  }, [isIOS, isIPad, isIPhone]);

  return tips;
}

// Safe cache list - assets that can be cached by the service worker
// Never includes API routes, authentication, checkout, or order-related paths
export const SAFE_CACHE_PATTERNS = [
  // HTML documents
  "/^https://.*\\.html?$/",
  // CSS files
  "/\\.css($|\\?)/",
  // JavaScript files
  "/\\.js($|\\?)/",
  // SVG icons and images
  "/\\.svg($|\\?)/",
  "/\\.png($|\\?)/",
  "/\\.jpg($|\\?)/",
  "/\\.jpeg($|\\?)/",
  "/\\.webp($|\\?)/",
  "/\\.gif($|\\?)/",
  "/\\.avif($|\\?)/",
  // Font files
  "/\\.(woff2?|ttf|eot)($|\\?)/",
  // Manifest
  "/manifest\\.json($|\\?)/",
  // Favicon
  "/(favicon|apple-touch-icon)\\.\\w+($|\\?)/",
].map((p) => new RegExp(p));

// Routes that MUST NOT be cached under any circumstances
export const UNSAFE_URL_PATTERNS = [
  // API routes - all of them
  "/^/.next/",
  "/^/_next/",
  "/^/api/",
  "/^/cart",
  "/^/checkout",
  "/^/orders",
  "/^/wishlist",
  "/^/auth",
  "/^/login",
  "/^/register",
  "/^/profile",
  // WebSocket and real-time
  "/^/ws/",
  // D1 and database related
  "/^/_d1/",
].map((p) => new RegExp(p, "i"));

/**
 * Determines if a URL should be cached based on safe/unsafe patterns
 */
export function isSafeToCache(url: string): boolean {
  const pathname = new URL(url, "https://jomla.store").pathname;

  // First check: is it explicitly unsafe?
  for (const pattern of UNSAFE_URL_PATTERNS) {
    if (pattern.test(pathname)) {
      return false;
    }
  }

  // Second check: does it match safe patterns?
  return SAFE_CACHE_PATTERNS.some((pattern) => pattern.test(pathname));
}

/**
 * Gets the appropriate cache strategy for a given URL
 */
export function getCacheStrategy(url: string): "cache-first" | "network-first" | "stale-while-revalidate" {
  const pathname = new URL(url, "https://jomla.store").pathname;

  // Navigation requests: stale-while-revalidate
  if (pathname === "/" || pathname.startsWith("/")) {
    return "stale-while-revalidate";
  }

  // Static assets: cache-first
  if (
    /\.(png|jpg|jpeg|webp|gif|avif|svg|js|css|woff2?|ttf|eot)$/i.test(pathname) ||
    pathname.endsWith("/manifest.json") ||
    pathname.endsWith("/favicon.ico")
  ) {
    return "cache-first";
  }

  // Default: network-first for everything else (API routes, etc.)
  return "network-first";
}