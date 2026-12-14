import { cn } from "@/lib/utils";
import { getProductStock } from "@/lib/catalog";
import type { Product } from "@/types";

type StockIndicatorProps = {
  product: Product;
  className?: string;
  showLabel?: boolean;
};

export function StockIndicator({
  product,
  className,
  showLabel = true,
}: StockIndicatorProps) {
  const stock = getProductStock(product);

  const state =
    stock <= 0
      ? { label: "خلصت الكمية", dot: "bg-plum/35", text: "text-muted" }
      : stock <= 6
        ? { label: "كمية محدودة", dot: "bg-butter-deep", text: "text-plum/70" }
        : { label: "متوفر", dot: "bg-sage", text: "text-plum/70" };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[0.68rem] font-medium",
        state.text,
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", state.dot)}
        aria-hidden="true"
      />
      {showLabel ? state.label : null}
    </span>
  );
}
