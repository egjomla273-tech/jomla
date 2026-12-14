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

"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const INSTALL_STATE_KEY = "wasA2HS";

type IOSDetection = {
  isIOS: boolean;
  isSafari: boolean;
  isIPad: boolean;
  isIPhone: boolean;
  isWebView: boolean;
};

const emptyIOSDetection: IOSDetection = {
  isIOS: false,
  isSafari: false,
  isIPad: false,
  isIPhone: false,
  isWebView: false,
};

function readWasA2HS(): boolean {
  if (typeof window === "undefined") return false;

  try {
    return window.localStorage.getItem(INSTALL_STATE_KEY) === "1";
  } catch {
    return false;
  }
}

function detectStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;

  try {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      return true;
    }
  } catch {
    // matchMedia is unavailable in some embedded browsers.
  }

  const navigatorWithStandalone = window.navigator as Navigator & {
    standalone?: boolean;
  };

  return navigatorWithStandalone.standalone === true;
}

function detectIOS(): IOSDetection {
  if (typeof navigator === "undefined") {
    return emptyIOSDetection;
  }

  const userAgent = navigator.userAgent || "";
  const isIPad = /iPad/.test(userAgent);
  const isIPhone = /iPhone/.test(userAgent);
  const isIOS = isIPad || isIPhone;
  const isSafari =
    typeof window !== "undefined" &&
    !("InstallTrigger" in window) &&
    /Apple Computer/.test(userAgent);
  const navigatorWithStandalone = navigator as Navigator & {
    standalone?: boolean;
  };
  const isWebView =
    navigatorWithStandalone.standalone === true ||
    /(wv|embedded|miniframe)/i.test(userAgent);

  return { isIOS, isSafari, isIPad, isIPhone, isWebView };
}

// Wait for the app to be hydrated before showing prompts
export function useBeforeInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setIsInstallable(true);
      setShowPrompt(true);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setIsInstallable(false);
      setShowPrompt(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  return { deferredPrompt, isInstallable, showPrompt, setShowPrompt };
}

type StandaloneState = {
  isStandalone: boolean;
  wasA2HS: boolean;
};

const serverStandaloneState: StandaloneState = {
  isStandalone: false,
  wasA2HS: false,
};

let standaloneSnapshot: StandaloneState = serverStandaloneState;
let standaloneSnapshotKey = "";

function getStandaloneSnapshot(): StandaloneState {
  if (typeof window === "undefined") return serverStandaloneState;

  const key = `${detectStandaloneMode()}|${readWasA2HS()}`;
  if (key !== standaloneSnapshotKey) {
    standaloneSnapshotKey = key;
    standaloneSnapshot = {
      isStandalone: detectStandaloneMode(),
      wasA2HS: readWasA2HS(),
    };
  }

  return standaloneSnapshot;
}

function getStandaloneServerSnapshot(): StandaloneState {
  return serverStandaloneState;
}

function subscribeToStandalone(onChange: () => void) {
  if (typeof window === "undefined") return () => {};

  let displayModeQuery: MediaQueryList | null = null;
  try {
    displayModeQuery = window.matchMedia("(display-mode: standalone)");
    displayModeQuery.addEventListener("change", onChange);
  } catch {
    displayModeQuery = null;
  }

  window.addEventListener("appinstalled", onChange);
  window.addEventListener("storage", onChange);

  return () => {
    displayModeQuery?.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Detect if the app is running in standalone mode
export function useStandaloneMode() {
  return useSyncExternalStore(
    subscribeToStandalone,
    getStandaloneSnapshot,
    getStandaloneServerSnapshot,
  );
}

let iosSnapshot: IOSDetection | null = null;

function getIOSSnapshot(): IOSDetection {
  if (typeof navigator === "undefined") return emptyIOSDetection;
  if (!iosSnapshot) iosSnapshot = detectIOS();
  return iosSnapshot;
}

function getIOSServerSnapshot(): IOSDetection {
  return emptyIOSDetection;
}

function subscribeToIOS() {
  return () => {};
}

// Check if iOS Safari - for A2HS instructions
export function useIOSDetection() {
  return useSyncExternalStore(
    subscribeToIOS,
    getIOSSnapshot,
    getIOSServerSnapshot,
  );
}

// iOS Add to Home Screen instructions
export function useA2HSTips() {
  const { isIPad, isIPhone } = useIOSDetection();

  const tips = useMemo(() => {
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
  }, [isIPad, isIPhone]);

  return tips;
}

// Safe cache list - assets that can be cached by the service worker.
// Never includes API routes, authentication, checkout, or order-related paths.
export const SAFE_CACHE_PATTERNS: RegExp[] = [
  /\.html?($|\?)/i,
  /\.css($|\?)/i,
  /\.js($|\?)/i,
  /\.svg($|\?)/i,
  /\.png($|\?)/i,
  /\.jpe?g($|\?)/i,
  /\.webp($|\?)/i,
  /\.gif($|\?)/i,
  /\.avif($|\?)/i,
  /\.(woff2?|ttf|eot)($|\?)/i,
  /manifest\.json($|\?)/i,
  /(favicon|apple-touch-icon)\.\w+($|\?)/i,
];

// Routes that MUST NOT be cached under any circumstances
export const UNSAFE_URL_PATTERNS: RegExp[] = [
  /^\/_next\//i,
  /^\/api\//i,
  /^\/cart(?:\/|$)/i,
  /^\/checkout(?:\/|$)/i,
  /^\/orders(?:\/|$)/i,
  /^\/wishlist(?:\/|$)/i,
  /^\/auth(?:\/|$)/i,
  /^\/login(?:\/|$)/i,
  /^\/register(?:\/|$)/i,
  /^\/profile(?:\/|$)/i,
  /^\/ws\//i,
  /^\/_d1\//i,
];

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
 * Gets the appropriate cache strategy for a given URL.
 *
 * Navigations are deliberately network-first so a newly deployed HTML
 * document can never be paired with JavaScript chunks from an older build.
 */
export function getCacheStrategy(
  url: string,
): "cache-first" | "network-first" | "stale-while-revalidate" {
  const pathname = new URL(url, "https://jomla.store").pathname;

  for (const pattern of UNSAFE_URL_PATTERNS) {
    if (pattern.test(pathname)) {
      return "network-first";
    }
  }

  if (SAFE_CACHE_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return "cache-first";
  }

  // Default: network-first for navigations and everything else.
  return "network-first";
}
