"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AUTO_INSTALL_PROMPT_DELAY_MS,
  PWA_STORAGE_KEYS,
  clearInstalledFlag,
  detectPwaEnvironment,
  detectStandaloneMode,
  getInstallPlatform,
  isInstallDismissed,
  markInstallDismissed,
  markInstalledFlag,
  readInstallDismissedAt,
  readInstalledFlag,
  type BeforeInstallPromptEvent,
  type InstallPlatform,
  type PwaEnvironment,
} from "@/lib/pwa";

export type InstallStatus =
  | "idle"
  | "prompting"
  | "accepted"
  | "dismissed"
  | "error"
  | "unavailable"
  | "ios-guide";

type PwaInstallContextValue = {
  ready: boolean;
  environment: PwaEnvironment;
  platform: InstallPlatform;
  canPrompt: boolean;
  isInstalled: boolean;
  isInstallAvailable: boolean;
  dialogOpen: boolean;
  installStatus: InstallStatus;
  openInstallDialog: () => void;
  handleDialogOpenChange: (open: boolean) => void;
  dismissInstallDialog: () => void;
  promptInstall: () => Promise<void>;
};

const serverEnvironment: PwaEnvironment = {
  isIOS: false,
  isIPad: false,
  isIOSSafari: false,
  isStandalone: false,
};

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

const SKIPPED_AUTO_PROMPT_PATHS = ["/admin", "/checkout"];

function shouldSkipAutoPrompt(pathname: string | null): boolean {
  if (!pathname) return true;
  return SKIPPED_AUTO_PROMPT_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [environment, setEnvironment] =
    useState<PwaEnvironment>(serverEnvironment);
  const [canPrompt, setCanPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [installStatus, setInstallStatus] = useState<InstallStatus>("idle");

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const autoPromptShownRef = useRef(false);

  // Initial client-side environment detection. Runs after hydration so the
  // server and first client render always agree.
  useEffect(() => {
    let cancelled = false;
    const nextEnvironment = detectPwaEnvironment();
    const capturedPrompt = window.__jomlaDeferredInstallPrompt ?? null;

    if (capturedPrompt && readInstalledFlag()) {
      clearInstalledFlag();
    }

    const installed =
      nextEnvironment.isStandalone ||
      (!capturedPrompt && readInstalledFlag());

    if (capturedPrompt) {
      deferredPromptRef.current = capturedPrompt;
    }

    // Defer the first state sync out of the effect body; this avoids a
    // cascading render while still keeping server and client markup identical.
    queueMicrotask(() => {
      if (cancelled) return;
      setCanPrompt(Boolean(capturedPrompt));
      setEnvironment(nextEnvironment);
      setIsInstalled(installed);
      setDismissedAt(readInstallDismissedAt());
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Browser installation events and display-mode changes.
  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      const promptEvent = event as BeforeInstallPromptEvent;
      if (typeof promptEvent.prompt !== "function") return;

      // A standalone window is already the installed app; ignore the event
      // even if a browser extension or a racing tab emits one.
      if (detectStandaloneMode()) {
        event.preventDefault();
        return;
      }

      // Chrome only fires this when the app is not installed. Clear any stale
      // installed flag (for example after the user uninstalled the app).
      if (readInstalledFlag()) clearInstalledFlag();
      setIsInstalled(false);

      event.preventDefault();
      deferredPromptRef.current = promptEvent;
      setCanPrompt(true);
      setInstallStatus("idle");
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      window.__jomlaDeferredInstallPrompt = null;
      setCanPrompt(false);
      setIsInstalled(true);
      setDialogOpen(false);
      setInstallStatus("accepted");
      markInstalledFlag();
    };

    const handleDisplayModeChange = () => {
      if (!detectStandaloneMode()) return;
      deferredPromptRef.current = null;
      setCanPrompt(false);
      setIsInstalled(true);
      setDialogOpen(false);
      markInstalledFlag();
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === PWA_STORAGE_KEYS.installed && readInstalledFlag()) {
        setIsInstalled(true);
        setDialogOpen(false);
      }
      if (event.key === PWA_STORAGE_KEYS.dismissedAt) {
        setDismissedAt(readInstallDismissedAt());
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("storage", handleStorage);

    let mediaQueries: MediaQueryList[] = [];
    try {
      mediaQueries = [
        "(display-mode: standalone)",
        "(display-mode: fullscreen)",
        "(display-mode: minimal-ui)",
      ].map((query) => window.matchMedia(query));
      mediaQueries.forEach((query) =>
        query.addEventListener("change", handleDisplayModeChange),
      );
    } catch {
      mediaQueries = [];
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("storage", handleStorage);
      mediaQueries.forEach((query) =>
        query.removeEventListener("change", handleDisplayModeChange),
      );
    };
  }, []);

  // Automatic prompt: only after the visitor has spent time on the page AND
  // interacted with it at least once. Never repeats after dismissal.
  useEffect(() => {
    if (!ready || isInstalled || dialogOpen) return;
    if (autoPromptShownRef.current) return;
    if (isInstallDismissed(dismissedAt)) return;
    if (shouldSkipAutoPrompt(pathname)) return;

    const platform = getInstallPlatform(environment, canPrompt);
    if (platform === "unsupported") return;

    let elapsed = false;
    let interacted = false;
    let disposed = false;

    const maybeOpen = () => {
      if (disposed || !elapsed || !interacted) return;
      if (autoPromptShownRef.current) return;
      if (document.visibilityState !== "visible") return;

      autoPromptShownRef.current = true;
      setDialogOpen(true);
    };

    const handleInteraction = () => {
      interacted = true;
      maybeOpen();
    };

    const timer = window.setTimeout(() => {
      elapsed = true;
      maybeOpen();
    }, AUTO_INSTALL_PROMPT_DELAY_MS);

    window.addEventListener("pointerdown", handleInteraction, { passive: true });
    window.addEventListener("keydown", handleInteraction);
    window.addEventListener("scroll", handleInteraction, { passive: true });

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
      window.removeEventListener("scroll", handleInteraction);
    };
  }, [
    ready,
    isInstalled,
    dialogOpen,
    dismissedAt,
    environment,
    canPrompt,
    pathname,
  ]);

  const dismissInstallDialog = useCallback(() => {
    const now = markInstallDismissed();
    setDismissedAt(now);
    setDialogOpen(false);
    setInstallStatus("idle");
  }, []);

  const openInstallDialog = useCallback(() => {
    if (!ready || isInstalled) return;
    if (!canPrompt && !environment.isIOSSafari) return;

    autoPromptShownRef.current = true;
    setInstallStatus("idle");
    setDialogOpen(true);
  }, [ready, isInstalled, canPrompt, environment.isIOSSafari]);

  const handleDialogOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        openInstallDialog();
        return;
      }
      dismissInstallDialog();
    },
    [openInstallDialog, dismissInstallDialog],
  );

  const promptInstall = useCallback(async () => {
    if (isInstalled) return;

    const promptEvent = deferredPromptRef.current;
    if (!promptEvent) {
      setInstallStatus(
        environment.isIOSSafari ? "ios-guide" : "unavailable",
      );
      return;
    }

    // beforeinstallprompt can only be used once.
    deferredPromptRef.current = null;
    if (window.__jomlaDeferredInstallPrompt === promptEvent) {
      window.__jomlaDeferredInstallPrompt = null;
    }
    setCanPrompt(false);
    setInstallStatus("prompting");

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;

      if (choice.outcome === "accepted") {
        markInstalledFlag();
        setIsInstalled(true);
        setDialogOpen(false);
        setInstallStatus("accepted");
        return;
      }

      const now = markInstallDismissed();
      setDismissedAt(now);
      setDialogOpen(false);
      setInstallStatus("dismissed");
    } catch {
      setInstallStatus("error");
    }
  }, [environment.isIOSSafari, isInstalled]);

  const platform = getInstallPlatform(environment, canPrompt);
  const isInstallAvailable = !isInstalled && platform !== "unsupported";

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      ready,
      environment,
      platform,
      canPrompt,
      isInstalled,
      isInstallAvailable,
      dialogOpen,
      installStatus,
      openInstallDialog,
      handleDialogOpenChange,
      dismissInstallDialog,
      promptInstall,
    }),
    [
      ready,
      environment,
      platform,
      canPrompt,
      isInstalled,
      isInstallAvailable,
      dialogOpen,
      installStatus,
      openInstallDialog,
      handleDialogOpenChange,
      dismissInstallDialog,
      promptInstall,
    ],
  );

  return (
    <PwaInstallContext.Provider value={value}>
      {children}
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall(): PwaInstallContextValue {
  const context = useContext(PwaInstallContext);
  if (!context) {
    throw new Error("usePwaInstall must be used within PwaInstallProvider");
  }
  return context;
}
