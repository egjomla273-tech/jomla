/**
 * PWA utilities for Jomla.
 *
 * This module intentionally has no React dependency so the detection and
 * storage helpers can be unit tested in Node. All browser APIs are guarded so
 * importing the module during server rendering is safe.
 */

export const PWA_STORAGE_KEYS = {
  dismissedAt: "jomla.pwa.install-dismissed-at",
  installed: "jomla.pwa.installed",
} as const;

/** Dismissed install dialog stays hidden from automatic prompts for 30 days. */
export const INSTALL_DISMISS_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

/** Minimum time on page before the automatic install dialog may appear. */
export const AUTO_INSTALL_PROMPT_DELAY_MS = 25_000;

export type InstallOutcome = "accepted" | "dismissed";

export type BeforeInstallPromptEvent = Event & {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: InstallOutcome;
    platform: string;
  }>;
  prompt: () => Promise<void>;
};

declare global {
  interface Window {
    /**
     * Set by the tiny inline capture script in the root layout so an early
     * beforeinstallprompt event is not lost before React hydrates.
     */
    __jomlaDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type IosInstallInfo = {
  isIOS: boolean;
  isIPad: boolean;
  isIOSSafari: boolean;
};

export type PwaEnvironment = IosInstallInfo & {
  isStandalone: boolean;
};

export type InstallPlatform = "chromium" | "ios-safari" | "unsupported";

export const INSTALL_BENEFITS = [
  {
    id: "fast",
    title: "وصول أسرع للتطبيق.",
  },
  {
    id: "fullscreen",
    title: "تجربة استخدام بملء الشاشة.",
  },
  {
    id: "home",
    title: "سهولة الوصول من الشاشة الرئيسية.",
  },
] as const;

export const IOS_INSTALL_STEPS = [
  {
    id: "share",
    text: "اضغط على زر المشاركة (Share) في Safari.",
  },
  {
    id: "add-to-home",
    text: 'اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).',
  },
  {
    id: "confirm",
    text: 'اضغط "إضافة" (Add).',
  },
] as const;

type IOSDetectionInput = {
  userAgent?: string | null;
  platform?: string | null;
  maxTouchPoints?: number | null;
};

/**
 * Detect iOS/iPadOS and whether the browser supports manual Add to Home Screen.
 *
 * iPadOS 13+ requests the desktop site by default, so its user agent reports
 * "Macintosh" while touch points remain available. Non-Safari iOS browsers and
 * in-app web views cannot add the site to the home screen and are excluded.
 */
export function detectIOSDevice(input: IOSDetectionInput = {}): IosInstallInfo {
  const userAgent = input.userAgent ?? "";
  const platform = input.platform ?? "";
  const maxTouchPoints = input.maxTouchPoints ?? 0;

  const isIPhoneOrIPod = /iPhone|iPod/i.test(userAgent);
  const isIPad = /iPad/i.test(userAgent);
  const isIPadOS =
    !isIPhoneOrIPod &&
    !isIPad &&
    maxTouchPoints > 1 &&
    (/Macintosh/i.test(userAgent) || /^MacIntel$/i.test(platform));

  const isIOS = isIPhoneOrIPod || isIPad || isIPadOS;

  const isOtherIOSBrowser =
    /(CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA|FBAN|FBAV|Instagram|MicroMessenger|Line\/)/i.test(
      userAgent,
    );

  const isSafari =
    isIOS &&
    /Safari\//i.test(userAgent) &&
    /Version\//i.test(userAgent) &&
    !isOtherIOSBrowser;

  return {
    isIOS,
    isIPad: isIPad || isIPadOS,
    isIOSSafari: isSafari,
  };
}

export function getInstallPlatform(
  ios: IosInstallInfo,
  canPrompt: boolean,
): InstallPlatform {
  if (canPrompt) return "chromium";
  if (ios.isIOSSafari) return "ios-safari";
  return "unsupported";
}

type MatchMediaLike = (query: string) => { matches: boolean } | null | undefined;

/** Check standalone/fullscreen/minimal-ui display modes without throwing. */
export function matchesStandaloneDisplayMode(
  matchMediaImpl?: MatchMediaLike,
): boolean {
  if (!matchMediaImpl) return false;

  try {
    return [
      "(display-mode: standalone)",
      "(display-mode: fullscreen)",
      "(display-mode: minimal-ui)",
    ].some((query) => matchMediaImpl(query)?.matches === true);
  } catch {
    return false;
  }
}

export function detectStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;

  const displayMode = matchesStandaloneDisplayMode((query) =>
    window.matchMedia(query),
  );

  const navigatorWithStandalone = window.navigator as Navigator & {
    standalone?: boolean;
  };

  return displayMode || navigatorWithStandalone.standalone === true;
}

export function detectPwaEnvironment(): PwaEnvironment {
  if (typeof window === "undefined") {
    return {
      isIOS: false,
      isIPad: false,
      isIOSSafari: false,
      isStandalone: false,
    };
  }

  const ios = detectIOSDevice({
    userAgent: window.navigator.userAgent,
    platform: window.navigator.platform,
    maxTouchPoints: window.navigator.maxTouchPoints,
  });

  return {
    ...ios,
    isStandalone: detectStandaloneMode(),
  };
}

/* -------------------------------------------------------------------------- */
/* Storage helpers (all tolerate unavailable/blocked localStorage)            */
/* -------------------------------------------------------------------------- */

export function readStorageValue(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorageValue(key: string, value: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeStorageValue(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore unavailable storage.
  }
}

export function readInstallDismissedAt(): number | null {
  const raw = readStorageValue(PWA_STORAGE_KEYS.dismissedAt);
  if (!raw) return null;

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function isInstallDismissed(
  dismissedAt: number | null,
  now = Date.now(),
): boolean {
  if (!dismissedAt) return false;
  return now - dismissedAt < INSTALL_DISMISS_COOLDOWN_MS;
}

export function markInstallDismissed(now = Date.now()): number {
  writeStorageValue(PWA_STORAGE_KEYS.dismissedAt, String(now));
  return now;
}

export function clearInstallDismissal(): void {
  removeStorageValue(PWA_STORAGE_KEYS.dismissedAt);
}

export function readInstalledFlag(): boolean {
  return readStorageValue(PWA_STORAGE_KEYS.installed) === "1";
}

export function markInstalledFlag(): void {
  writeStorageValue(PWA_STORAGE_KEYS.installed, "1");
}

export function clearInstalledFlag(): void {
  removeStorageValue(PWA_STORAGE_KEYS.installed);
}

/* -------------------------------------------------------------------------- */
/* Service worker cache policy helpers (kept for existing integrations)       */
/* -------------------------------------------------------------------------- */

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
 * Determines if a URL should be cached based on safe/unsafe patterns.
 */
export function isSafeToCache(url: string): boolean {
  const pathname = new URL(url, "https://jomla.store").pathname;

  for (const pattern of UNSAFE_URL_PATTERNS) {
    if (pattern.test(pathname)) {
      return false;
    }
  }

  return SAFE_CACHE_PATTERNS.some((pattern) => pattern.test(pathname));
}

/**
 * Gets the appropriate cache strategy for a given URL.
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

  return "network-first";
}
