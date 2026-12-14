"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import { CartIssues } from "@/components/cart/cart-issues";
import { CartLines } from "@/components/cart/cart-line-item";
import { CartSummary } from "@/components/cart/cart-summary";
import { EmptyState } from "@/components/store/empty-state";
import { Button } from "@/components/ui/button";
import { storeConfig } from "@/data/site";
import { calculateCartTotals } from "@/lib/cart";
import { useStore } from "@/lib/store";
import { formatNumber } from "@/lib/utils";

export function CartView() {
  const {
    hydrated,
    cartLines,
    cartItems,
    cartIssues,
    cartLoading,
    cartError,
    clearCart,
    notify,
    refreshCart,
  } = useStore();
  const totals = calculateCartTotals(cartItems);

  if (!hydrated || (cartLoading && cartLines.length > 0 && cartItems.length === 0)) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl bg-white/60"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-[1.5rem] bg-white/60" />
      </div>
    );
  }

  if (cartLines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="سلتك فاضية"
        description="لسه مفيش حاجة في سلتك. خدي جولة بين قطعنا المختارة، وأكيد هتلاقي تفصيلة تشبهك."
        action={{ label: "ابدئي التسوّق", href: "/shop" }}
        secondaryAction={{ label: "شوفي المفضلة", href: "/wishlist" }}
      />
    );
  }

  function handleClear() {
    clearCart();
    notify("السلة اتفرغت", "info");
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem] lg:gap-10">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <span className="font-semibold text-plum">
              {formatNumber(totals.lineCount)}
            </span>{" "}
            منتج · {formatNumber(totals.itemCount)} قطعة
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={refreshCart}
              disabled={cartLoading}
              className="inline-flex items-center gap-1.5 text-[0.7rem] font-medium text-muted transition-colors hover:text-plum disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${cartLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              تحديث السلة
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-[0.7rem] font-medium text-muted transition-colors hover:text-plum"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              فضّي السلة
            </button>
          </div>
        </div>

        {cartError ? (
          <p
            role="alert"
            className="mb-4 rounded-xl bg-pink px-3 py-2 text-xs font-medium text-plum"
          >
            {cartError}
          </p>
        ) : null}

        <CartIssues issues={cartIssues} className="mb-4" />

        {cartItems.length > 0 ? (
          <CartLines items={cartItems} />
        ) : (
          <div className="rounded-2xl border border-line bg-white/55 px-4 py-6 text-center">
            <p className="text-sm font-medium text-plum">
              مفيش منتجات متاحة في سلتك دلوقتي
            </p>
            <p className="mt-1 text-xs text-muted">
              شوفي التنبيهات اللي فوق، أو احذفي العناصر غير المتاحة وضيفي
              غيرها من المتجر.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] bg-white/55 px-4 py-3">
          <p className="text-xs text-muted">
            محتاجة مساعدة في اختيار المقاس أو اللون؟
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-plum underline-offset-4 hover:underline"
          >
            تواصلي معنا
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <Button asChild variant="outline" className="mt-5">
          <Link href="/shop">
            <ArrowRight aria-hidden="true" />
            كمّلي التسوّق
          </Link>
        </Button>
      </div>

      <aside className="rounded-[1.75rem] border border-line bg-white/70 p-5 shadow-card lg:sticky lg:top-24">
        <h2 className="flex items-center gap-2 text-base font-semibold text-plum">
          <Sparkles className="size-4 text-plum/55" aria-hidden="true" />
          ملخص الطلب
        </h2>

        <CartSummary totals={totals} className="mt-4" showShipping={false} />

        {cartItems.length > 0 ? (
          <Button asChild size="lg" className="mt-5 w-full">
            <Link href="/checkout">
              إتمام الطلب
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button type="button" size="lg" className="mt-5 w-full" disabled>
            إتمام الطلب
            <ArrowLeft aria-hidden="true" />
          </Button>
        )}

        {cartItems.length === 0 ? (
          <p className="mt-2 text-center text-[0.65rem] text-muted">
            ضيفي منتج متاح للسلة عشان تكمّلي الطلب.
          </p>
        ) : null}

        <div className="mt-4 space-y-2.5 border-t border-line pt-4">
          <p className="flex items-center gap-2 text-[0.68rem] text-muted">
            <Truck className="size-3.5 text-plum/50" aria-hidden="true" />
            التوصيل بيتحسب حسب المحافظة قبل تأكيد الطلب
          </p>
          <p className="flex items-center gap-2 text-[0.68rem] text-muted">
            <ShieldCheck className="size-3.5 text-plum/50" aria-hidden="true" />
            {storeConfig.payment.codLabel} متاح
          </p>
        </div>
      </aside>
    </div>
  );
}
