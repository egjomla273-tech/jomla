import { Truck } from "lucide-react";
import type { CartTotals } from "@/lib/cart";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

type CartSummaryProps = {
  totals: CartTotals;
  className?: string;
  showShipping?: boolean;
  compact?: boolean;
};

export function CartSummary({
  totals,
  className,
  showShipping = true,
  compact = false,
}: CartSummaryProps) {
  return (
    <div className={cn("space-y-2.5 text-sm", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted">المجموع الفرعي</span>
        <span className="font-medium text-plum">
          {formatPrice(totals.subtotal)}
        </span>
      </div>

      {totals.discount > 0 ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted">الخصم</span>
          <span className="font-medium text-plum">
            -{formatPrice(totals.discount)}
          </span>
        </div>
      ) : null}

      {showShipping ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted">الشحن التقديري</span>
          <span className="font-medium text-plum">
            {totals.shipping === 0
              ? totals.lineCount > 0
                ? "مجاني"
                : "—"
              : formatPrice(totals.shipping)}
          </span>
        </div>
      ) : null}

      <div className="border-t border-line pt-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-plum">الإجمالي</span>
          <span
            className={cn(
              "font-semibold text-plum",
              compact ? "text-base" : "text-xl",
            )}
          >
            {formatPrice(totals.total)}
          </span>
        </div>
        <p className="mt-1 text-[0.65rem] text-muted">
          شامل ضريبة القيمة المضافة · الشحن النهائي بيتحسب عند تأكيد الطلب
        </p>
      </div>

      {showShipping &&
      totals.lineCount > 0 &&
      totals.freeShippingThreshold > 0 ? (
        totals.freeShipping ? (
          <p className="flex items-center gap-1.5 rounded-xl bg-sage/20 px-3 py-2 text-[0.68rem] font-medium text-plum">
            <Truck className="size-3.5" aria-hidden="true" />
            طلبك بقى فيه شحن مجاني
          </p>
        ) : (
          <div className="rounded-xl bg-butter/35 px-3 py-2">
            <p className="text-[0.68rem] font-medium text-plum">
              فاضل {formatPrice(totals.freeShippingRemaining)} للشحن المجاني
            </p>
            <div
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/70"
              role="presentation"
            >
              <div
                className="h-full rounded-full bg-plum/70 transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    (totals.discountedSubtotal /
                      totals.freeShippingThreshold) *
                      100,
                  )}%`,
                  marginInlineStart: 0,
                }}
              />
            </div>
            <p className="mt-1 text-[0.6rem] text-muted">
              الشحن المجاني للطلبات فوق{" "}
              {formatNumber(totals.freeShippingThreshold)} ج.م
            </p>
          </div>
        )
      ) : null}
    </div>
  );
}
