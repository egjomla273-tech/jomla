import { cn, formatNumber, formatPrice } from "@/lib/utils";

type PriceProps = {
  price: number;
  oldPrice?: number;
  size?: "sm" | "md" | "lg";
  showDiscount?: boolean;
  className?: string;
};

export function Price({
  price,
  oldPrice,
  size = "md",
  showDiscount = true,
  className,
}: PriceProps) {
  const percent =
    oldPrice && oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : null;

  return (
    <span
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
        className,
      )}
    >
      <span
        className={cn(
          "whitespace-nowrap font-semibold text-plum",
          size === "sm" && "text-[0.9rem]",
          size === "md" && "text-base",
          size === "lg" && "text-2xl",
        )}
      >
        {formatPrice(price)}
      </span>
      {oldPrice && oldPrice > price ? (
        <span
          className={cn(
            "whitespace-nowrap text-muted line-through",
            size === "sm" && "text-[0.7rem]",
            size === "md" && "text-xs",
            size === "lg" && "text-sm",
          )}
        >
          {formatPrice(oldPrice)}
        </span>
      ) : null}
      {showDiscount && percent ? (
        <span
          className={cn(
            "whitespace-nowrap rounded-full bg-pink px-2 py-0.5 font-semibold text-plum",
            size === "lg" ? "text-[0.7rem]" : "text-[0.6rem]",
          )}
        >
          {formatNumber(percent)}٪-
        </span>
      ) : null}
    </span>
  );
}
