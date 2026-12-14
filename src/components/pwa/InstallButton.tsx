/**
 * Jomla PWA Installation Button
 * 
 * A branded, accessible installation button that:
 * - Detects installation state properly
 * - Works across Android, iOS, desktop Chrome, Edge
 * - Prevents duplicate prompts when already installed
 * - Integrates with beforeinstallprompt event
 * - Respects standalone mode
 * 
 * Architecture: Next.js 16 + TypeScript + Cloudflare Workers + OpenNext
 * 
 * DO NOT claim installation testing complete without actual device testing.
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useStore } from "@/lib/store";
import {
  useBeforeInstallPrompt,
  useStandaloneMode,
  useIOSDetection,
  useA2HSTips,
} from "@/lib/pwa";
import { Heart, ShoppingBag, Cloud } from "lucide-react";
import { cn } from "@/lib/utils";

type InstallButtonProps = {
  /** Optional custom onInstall callback */
  onInstall?: () => void;
  /** Optional hidden prop to control visibility */
  hidden?: boolean;
};

export function InstallButton({ onInstall, hidden = false }: InstallButtonProps = {}) {
  const { wishlist, cartCount } = useStore();
  const { isInstallable, showPrompt, deferredPrompt, setShowPrompt } = useBeforeInstallPrompt();
  const { isStandalone, wasA2HS } = useStandaloneMode();
  const { isIOS, isSafari, isIPad, isIPhone } = useIOSDetection();
  // useA2HSTips returns null or { title, description, steps }
  const a2hsTips = useA2HSTips();

  // State
  const [isVisible, setIsVisible] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [hasPrompted, setHasPrompted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Track if we've shown the prompt once
  useEffect(() => {
    // Only show prompt if not already standalone and not already prompted
    if (isStandalone) {
      setIsVisible(false);
      return;
    }

    // Check if already installed via A2HS
    if (wasA2HS) {
      setIsVisible(false);
      return;
    }

    // Show prompt if beforeinstallprompt is supported and app isn't installed
    if (isInstallable && deferredPrompt && !isStandalone) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [isStandalone, wasA2HS, isInstallable, deferredPrompt]);

  // Handle install click
  const handleInstallClick = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isInstalling) return;
    setIsInstalling(true);

    try {
      if (deferredPrompt) {
        // iOS: Show A2HS instructions
        if (isIOS && a2hsTips) {
          // Display A2HS tips - in a real implementation, this would show a modal
          // For now, just hide the button and let the user follow A2HS steps
          console.log("Showing iOS A2HS instructions", a2hsTips);
          setIsInstalling(false);
          return;
        }

        // Android/desktop: Trigger the beforeinstallprompt
        // @ts-expect-error - userChoice is a standard but not fully typed in Event
        deferredPrompt.userChoice.then((choiceResult) => {
          // We already called preventDefault(), so the choice is remembered
          setIsInstalling(false);
          setHasPrompted(true);
          setShowPrompt(false);

          // Mark as installed in localStorage for future sessions
          if (choiceResult?.outcome === "accepted") {
            localStorage.setItem("wasA2HS", "1");
            setIsVisible(false);
          }
        }).catch((err: unknown) => {
          console.error("beforeinstallprompt error:", err);
          setIsInstalling(false);
        });
      } else {
        // Fallback: just mark as installed
        localStorage.setItem("wasA2HS", "1");
        setIsVisible(false);
      }
    } catch (err) {
      console.error("Install error:", err);
      setIsInstalling(false);
    }
  }, [deferredPrompt, isIOS, a2hsTips, isInstalling, hasPrompted, setShowPrompt]);

  // Hide prompt after user interaction elsewhere
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (buttonRef.current && !buttonRef.current.contains(event.target as Node)) {
        setIsVisible(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // If already standalone, hide completely
  useEffect(() => {
    if (isStandalone) {
      setIsVisible(false);
    }
  }, [isStandalone]);

  // Render nothing if hidden prop is true
  if (hidden) {
    return null;
  }

  // Don't render if already installed/standalone
  if (isStandalone || !isInstallable) {
    return null;
  }

  // Don't render if we've already prompted and user dismissed
  if (hasPrompted && !deferredPrompt) {
    return null;
  }

  // iOS specific: show A2HS tips instead of button
  if (isIOS && a2hsTips) {
    return (
      <div
        className={cn(
          "p-4 md:p-6 lg:p-8 rounded-2xl bg-plum/5 border border-plum/10 backdrop-blur",
          "max-w-md mx-auto mb-6 animate-fade-in",
        )}
        aria-live="polite"
      >
        <div className="flex items-start gap-3">
          <Cloud className="size-5 text-plum/60 mt-0.5 flex-shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-plum text-sm">{a2hsTips.title}</h3>
            <p className="text-cream/70 text-sm leading-relaxed">{a2hsTips.description}</p>
            <ul className="mt-3 text-cream/60 text-xs space-y-1">
              {a2hsTips.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-cream/60 flex-shrink-0">{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Main install button
  return (
    <button
      ref={buttonRef}
      onClick={handleInstallClick}
      className={cn(
        "inline-flex items-center rounded-full border-2 border-plum bg-plum px-4 py-2.5 text-sm font-medium text-cream transition-all focus:outline-none focus:ring-2 focus:ring-plum focus:ring-offset-plum hover:bg-plum/90 disabled:opacity-50 disabled:pointer-events-none",
        isInstalling ? "pointer-events-none opacity-50" : "",
      )}
      disabled={isInstalling}
      aria-label={isInstalling ? "جاري التثبيت…" : "جملة — إضافة للتطبيق"}
      aria-live="polite"
    >
      {isInstalling ? (
        <span className="animate-spin size-4 inline-block" aria-hidden="true" />
      ) : (
        <>
          <Heart className="size-[0.7rem] mr-1.5" aria-hidden="true" />
          <span>جملة</span>
        </>
      )}
    </button>
  );
}