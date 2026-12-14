"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Check,
  Download,
  Home,
  Maximize2,
  Share,
  SquarePlus,
  X,
  Zap,
} from "lucide-react";
import { FlowerMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { INSTALL_BENEFITS, IOS_INSTALL_STEPS } from "@/lib/pwa";
import { cn, formatNumber } from "@/lib/utils";
import { usePwaInstall } from "./install-provider";

const BENEFIT_ICONS = {
  fast: Zap,
  fullscreen: Maximize2,
  home: Home,
} as const;

const STEP_ICONS = {
  share: Share,
  "add-to-home": SquarePlus,
  confirm: Check,
} as const;

export function InstallDialog() {
  const {
    environment,
    platform,
    dialogOpen,
    installStatus,
    handleDialogOpenChange,
    promptInstall,
  } = usePwaInstall();

  const isIOSGuide = platform === "ios-safari" && environment.isIOS;
  const isPrompting = installStatus === "prompting";
  const hasError = installStatus === "error";

  return (
    <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
      <DialogPortal>
        <DialogOverlay className="bg-plum/40 dark:bg-black/65" />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-[1.75rem] border border-line bg-cream p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-plum shadow-soft outline-none",
            "[color-scheme:light] dark:[color-scheme:dark] dark:border-white/10 dark:bg-[#221c22] dark:text-cream",
            "data-[state=open]:animate-[install-sheet-in_320ms_cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:animate-[install-sheet-out_200ms_ease-in_forwards]",
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[1.75rem] sm:p-7",
            "sm:data-[state=open]:animate-[rise-in_260ms_cubic-bezier(0.22,1,0.36,1)] sm:data-[state=closed]:animate-[fade-out_160ms_ease-in_forwards]",
          )}
        >
          <DialogClose
            className="absolute end-4 top-4 grid size-9 place-items-center rounded-full border border-line bg-white/70 text-plum transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum dark:border-white/10 dark:bg-white/5 dark:text-cream dark:hover:bg-white/10"
            aria-label="إغلاق نافذة التثبيت"
          >
            <X className="size-4" aria-hidden="true" />
          </DialogClose>

          <div className="mx-auto flex max-w-md flex-col items-center pt-2 text-center">
            <span className="relative grid size-16 place-items-center rounded-[1.4rem] bg-plum text-cream shadow-lift dark:bg-cream dark:text-plum">
              <FlowerMark
                className="size-8"
                centerClassName="fill-pink"
              />
              <span
                className="absolute -bottom-1 -end-1 grid size-6 place-items-center rounded-full bg-sage text-plum ring-4 ring-cream dark:ring-[#221c22]"
                aria-hidden="true"
              >
                <Download className="size-3" strokeWidth={2.4} />
              </span>
            </span>

            <DialogTitle className="mt-4 text-balance text-xl font-semibold leading-8 sm:text-2xl">
              ثبّت التطبيق على شاشتك الرئيسية
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-7 text-muted dark:text-cream/65">
              خلي جُملة دايمًا معاكِ. ثبّتي التطبيق عشان توصلي للمنتجات
              أسرع وتستمتعي بتجربة كاملة من غير متصفح.
            </DialogDescription>

            <ul className="mt-5 grid w-full gap-2">
              {INSTALL_BENEFITS.map((benefit) => {
                const Icon = BENEFIT_ICONS[benefit.id];
                return (
                  <li
                    key={benefit.id}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white/65 px-3.5 py-3 text-start dark:border-white/10 dark:bg-white/5"
                  >
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-pink/70 text-plum dark:bg-lavender/15 dark:text-lavender"
                      aria-hidden="true"
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="text-sm font-medium text-plum dark:text-cream">
                      {benefit.title}
                    </span>
                  </li>
                );
              })}
            </ul>

            {isIOSGuide ? (
              <section
                className="mt-5 w-full rounded-2xl border border-line bg-white/65 p-4 text-start dark:border-white/10 dark:bg-white/5"
                aria-labelledby="ios-install-guide-title"
              >
                <h2
                  id="ios-install-guide-title"
                  className="text-sm font-semibold text-plum dark:text-cream"
                >
                  خطوات التثبيت على {environment.isIPad ? "الآيباد" : "الآيفون"}
                </h2>
                <p className="mt-1 text-xs leading-6 text-muted dark:text-cream/60">
                  التثبيت اليدوي متاح من متصفح Safari.
                </p>
                <ol className="mt-3 space-y-3">
                  {IOS_INSTALL_STEPS.map((step, index) => {
                    const Icon = STEP_ICONS[step.id];
                    return (
                      <li key={step.id} className="flex items-start gap-3">
                        <span
                          className="grid size-8 shrink-0 place-items-center rounded-full bg-plum text-cream dark:bg-cream dark:text-plum"
                          aria-hidden="true"
                        >
                          <Icon className="size-4" strokeWidth={1.8} />
                        </span>
                        <span className="min-w-0 flex-1 pt-1 text-sm leading-6 text-plum dark:text-cream/90">
                          <span className="me-1.5 font-semibold text-plum/60 dark:text-cream/50">
                            {formatNumber(index + 1)}.
                          </span>
                          {step.text}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null}

            {hasError ? (
              <p
                role="alert"
                className="mt-4 w-full rounded-2xl border border-pink-deep/40 bg-pink/70 px-4 py-3 text-start text-xs leading-6 text-plum dark:border-pink-deep/20 dark:bg-pink/10 dark:text-pink"
              >
                حصلت مشكلة وإحنا بنفتح نافذة التثبيت. جرّبي تاني أو ثبّتي
                التطبيق من قائمة المتصفح.
              </p>
            ) : null}

            <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:items-center">
              {isIOSGuide ? (
                <DialogClose asChild>
                  <Button
                    type="button"
                    size="lg"
                    className="w-full sm:flex-1 dark:bg-cream dark:text-plum dark:hover:bg-white"
                  >
                    تمام
                  </Button>
                </DialogClose>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  onClick={() => void promptInstall()}
                  disabled={isPrompting}
                  aria-busy={isPrompting}
                  className="w-full sm:flex-1 dark:bg-cream dark:text-plum dark:hover:bg-white"
                >
                  {isPrompting ? (
                    <>
                      <span
                        className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                        aria-hidden="true"
                      />
                      جارٍ فتح نافذة التثبيت…
                    </>
                  ) : (
                    <>
                      <Download aria-hidden="true" />
                      تثبيت التطبيق
                    </>
                  )}
                </Button>
              )}

              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="w-full text-muted hover:bg-plum/5 dark:text-cream/70 dark:hover:bg-white/5 sm:w-auto"
                >
                  ربما لاحقًا
                </Button>
              </DialogClose>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
