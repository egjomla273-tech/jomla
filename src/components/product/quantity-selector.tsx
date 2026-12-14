"use client";

import { Minus, Plus } from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";

type QuantitySelectorProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  label?: string;
};

export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max,
  size = "md",
  disabled = false,
  className,
  label = "الكمية",
}: QuantitySelectorProps) {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-line bg-white",
        size === "sm" ? "h-9" : "h-11",
        className,
      )}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={!canDecrease}
        aria-label="تقليل الكمية"
        className={cn(
          "grid h-full place-items-center rounded-full text-plum transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-35",
          size === "sm" ? "w-8" : "w-10",
        )}
      >
        <Minus
          className={size === "sm" ? "size-3" : "size-3.5"}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      <span
        className={cn(
          "min-w-7 text-center font-semibold text-plum",
          size === "sm" ? "text-xs" : "text-sm",
        )}
        aria-live="polite"
      >
        {formatNumber(value)}
      </span>

      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={!canIncrease}
        aria-label="زيادة الكمية"
        className={cn(
          "grid h-full place-items-center rounded-full text-plum transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-35",
          size === "sm" ? "w-8" : "w-10",
        )}
      >
        <Plus
          className={size === "sm" ? "size-3" : "size-3.5"}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
