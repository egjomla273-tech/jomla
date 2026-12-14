"use client";

import Link from "next/link";
import { ArrowLeft, ShoppingBag, X } from "lucide-react";
import { CartIssues } from "@/components/cart/cart-issues";
import { CartLines } from "@/components/cart/cart-line-item";
import { CartSummary } from "@/components/cart/cart-summary";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  SheetContent,
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { calculateCartTotals } from "@/lib/cart";
import { formatNumber } from "@/lib/utils";

export function CartDrawer() {
  const {
    cartOpen,
    closeCart,
    cartLines,
    cartItems,
    cartIssues,
    cartLoading,
    cartError,
    hydrated,
  } = useStore();
  const totals = calculateCartTotals(cartItems);

  return (
    <Dialog
      open={cartOpen}
      onOpenChange={(open) => {
        if (!open) closeCart();
      }}
    >
      <SheetContent className="max-w-md bg-cream" aria-describedby={undefined}>
        <div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5">
          <div>
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-plum">
              <ShoppingBag className="size-4.5 text-plum/60" aria-hidden="true" />
              سلة التسوق
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-xs text-muted">
              {hydrated
                ? totals.itemCount > 0
                  ? `${formatNumber(totals.itemCount)} منتج في سلتك`
                  : "سلتك فاضية دلوقتي"
                : "بنجهّز سلتك…"}
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="إغلاق السلة"
            className="grid size-9 place-items-center rounded-full border border-line bg-white/70 text-plum transition-colors hover:bg-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {!hydrated ||
        (cartLoading && cartLines.length > 0 && cartItems.length === 0) ? (
          <div className="flex-1 space-y-3 p-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl bg-white/60"
              />
            ))}
          </div>
        ) : cartLines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-pink/70 text-plum">
              <ShoppingBag className="size-6" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="mt-5 text-lg font-semibold text-plum">
              سلتك فاضية
            </p>
            <p className="mt-2 max-w-[16rem] text-sm leading-relaxed text-muted">
              ابدئي من قطعنا المختارة، وكل تفصيلة صغيرة تستاهل.
            </p>
            <Button asChild className="mt-6">
              <Link href="/shop" onClick={closeCart}>
                تسوّقي دلوقتي
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {cartError ? (
                <p
                  role="alert"
                  className="rounded-xl bg-pink px-3 py-2 text-xs font-medium text-plum"
                >
                  {cartError}
                </p>
              ) : null}

              <CartIssues issues={cartIssues} compact />

              {cartItems.length > 0 ? (
                <CartLines items={cartItems} compact onNavigate={closeCart} />
              ) : (
                <p className="rounded-2xl border border-line bg-white/55 px-4 py-6 text-center text-xs leading-relaxed text-muted">
                  مفيش منتجات متاحة في سلتك دلوقتي. شوفي التنبيهات
                  اللي فوق أو احذفي العناصر غير المتاحة.
                </p>
              )}
            </div>

            <div className="border-t border-line bg-cream/95 p-4 backdrop-blur sm:p-5">
              <CartSummary totals={totals} compact showShipping={false} />
              <div className="mt-4 grid gap-2">
                {cartItems.length > 0 ? (
                  <Button asChild size="lg" className="w-full">
                    <Link href="/checkout" onClick={closeCart}>
                      إتمام الطلب
                      <ArrowLeft aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <Button type="button" size="lg" className="w-full" disabled>
                    إتمام الطلب
                    <ArrowLeft aria-hidden="true" />
                  </Button>
                )}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/cart" onClick={closeCart}>
                    عرض السلة
                  </Link>
                </Button>
              </div>
              <p className="mt-3 text-center text-[0.62rem] text-muted">
                الدفع عند الاستلام متاح · الشحن بيتحسب قبل التأكيد
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Dialog>
  );
}
