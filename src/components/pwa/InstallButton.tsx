"use client";

import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePwaInstall } from "./install-provider";

type InstallButtonProps = {
  /** Presentation used by the existing header menu and footer. */
  variant?: "default" | "menu" | "footer";
  className?: string;
  /** Called before opening, so a menu can close without stealing focus. */
  onBeforeOpen?: () => void;
};

/**
 * Manual entry point for the installation dialog. It is only rendered when
 * installation is actually available, and it never triggers a native prompt
 * by itself (the dialog owns that flow).
 */
export function InstallButton({
  variant = "default",
  className,
  onBeforeOpen,
}: InstallButtonProps) {
  const { ready, isInstalled, isInstallAvailable, openInstallDialog } =
    usePwaInstall();

  if (!ready || isInstalled || !isInstallAvailable) {
    return null;
  }

  const handleClick = () => {
    onBeforeOpen?.();

    // Let a closing sheet finish its exit animation before opening a new
    // modal. The timeout is intentionally not cancelled: the trigger can
    // unmount as part of closing the menu, while the dialog should still open.
    window.setTimeout(openInstallDialog, onBeforeOpen ? 240 : 0);
  };

  if (variant === "footer") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={cn("transition-colors hover:text-cream", className)}
      >
        تثبيت التطبيق
      </button>
    );
  }

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border border-line bg-white/55 px-3 py-3 text-start text-sm font-medium text-plum transition-colors hover:border-plum/25 hover:bg-white",
          className,
        )}
      >
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-pink/60 text-plum"
          aria-hidden="true"
        >
          <Download className="size-4" strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block">ثبّت التطبيق</span>
          <span className="mt-0.5 block text-xs font-normal text-muted">
            أضيفيه لشاشتك الرئيسية
          </span>
        </span>
        <ArrowLeft className="size-4 shrink-0 text-plum/30" aria-hidden="true" />
      </button>
    );
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleClick} className={className}>
      <Download aria-hidden="true" />
      تثبيت التطبيق
    </Button>
  );
}
