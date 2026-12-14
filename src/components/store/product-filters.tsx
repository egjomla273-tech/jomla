"use client";

import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatNumber } from "@/lib/utils";
import type { Category } from "@/types";

export type FilterValue = {
  category: string;
  min?: number;
  max?: number;
  available: boolean;
};

type ProductFiltersProps = {
  categories: Category[];
  value: FilterValue;
  priceBounds: { min: number; max: number };
  showCategories?: boolean;
  onChange: (next: Partial<FilterValue>) => void;
  onClear: () => void;
  className?: string;
};

const pricePresets: Array<{ label: string; min?: number; max?: number }> = [
  { label: "أقل من ١٠٠", max: 99 },
  { label: "١٠٠ — ٢٠٠", min: 100, max: 200 },
  { label: "٢٠٠ — ٣٠٠", min: 200, max: 300 },
  { label: "أكثر من ٣٠٠", min: 300 },
];

export function ProductFilters({
  categories,
  value,
  priceBounds,
  showCategories = true,
  onChange,
  onClear,
  className,
}: ProductFiltersProps) {
  const [minDraft, setMinDraft] = useState(value.min?.toString() ?? "");
  const [maxDraft, setMaxDraft] = useState(value.max?.toString() ?? "");
  const [syncedMin, setSyncedMin] = useState(value.min);
  const [syncedMax, setSyncedMax] = useState(value.max);

  if (syncedMin !== value.min || syncedMax !== value.max) {
    setSyncedMin(value.min);
    setSyncedMax(value.max);
    setMinDraft(value.min?.toString() ?? "");
    setMaxDraft(value.max?.toString() ?? "");
  }

  const hasPrice = value.min !== undefined || value.max !== undefined;

  function applyPrice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const min = Number(minDraft);
    const max = Number(maxDraft);

    onChange({
      min: minDraft && Number.isFinite(min) ? Math.max(0, min) : undefined,
      max: maxDraft && Number.isFinite(max) ? Math.max(0, max) : undefined,
    });
  }

  function togglePreset(preset: { min?: number; max?: number }) {
    if (value.min === preset.min && value.max === preset.max) {
      onChange({ min: undefined, max: undefined });
    } else {
      onChange({ min: preset.min, max: preset.max });
    }
  }

  return (
    <div className={cn("space-y-5", className)}>
      {showCategories ? (
        <section aria-labelledby="filter-categories">
          <h2
            id="filter-categories"
            className="text-xs font-semibold text-plum"
          >
            الفئة
          </h2>
          <div className="mt-2.5 space-y-1">
            <button
              type="button"
              onClick={() => onChange({ category: "" })}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors",
                value.category === ""
                  ? "bg-plum text-cream"
                  : "text-plum/75 hover:bg-white",
              )}
            >
              <span>كل المنتجات</span>
              <span
                className={cn(
                  "text-[0.62rem]",
                  value.category === "" ? "text-cream/65" : "text-muted",
                )}
              >
                {formatNumber(
                  categories.reduce(
                    (total, category) => total + category.productCount,
                    0,
                  ),
                )}
              </span>
            </button>

            {categories.map((category) => {
              const active = value.category === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onChange({ category: category.id })}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors",
                    active
                      ? "bg-plum text-cream"
                      : "text-plum/75 hover:bg-white",
                  )}
                >
                  <span>{category.name}</span>
                  <span
                    className={cn(
                      "text-[0.62rem]",
                      active ? "text-cream/65" : "text-muted",
                    )}
                  >
                    {formatNumber(category.productCount)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="filter-price" className="border-t border-line pt-5">
        <div className="flex items-center justify-between">
          <h2 id="filter-price" className="text-xs font-semibold text-plum">
            السعر
          </h2>
          {hasPrice ? (
            <button
              type="button"
              onClick={() => onChange({ min: undefined, max: undefined })}
              className="text-[0.62rem] text-muted transition-colors hover:text-plum"
            >
              مسح
            </button>
          ) : null}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {pricePresets.map((preset) => {
            const active =
              value.min === preset.min && value.max === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => togglePreset(preset)}
                className={cn(
                  "rounded-full border px-2.5 py-1.5 text-[0.62rem] transition-colors",
                  active
                    ? "border-plum bg-plum text-cream"
                    : "border-plum/15 bg-white/70 text-plum/75 hover:border-plum/30",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={applyPrice} className="mt-3 flex items-end gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-[0.6rem] text-muted">من</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={priceBounds.max}
              value={minDraft}
              onChange={(event) => setMinDraft(event.target.value)}
              placeholder={String(priceBounds.min)}
              className="h-9 rounded-xl px-3 text-xs"
              dir="ltr"
            />
          </label>
          <span className="pb-2.5 text-xs text-muted">—</span>
          <label className="flex-1">
            <span className="mb-1 block text-[0.6rem] text-muted">إلى</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={priceBounds.max}
              value={maxDraft}
              onChange={(event) => setMaxDraft(event.target.value)}
              placeholder={String(priceBounds.max)}
              className="h-9 rounded-xl px-3 text-xs"
              dir="ltr"
            />
          </label>
          <Button type="submit" size="iconSm" variant="outline" aria-label="طبّقي نطاق السعر">
            <Check aria-hidden="true" />
          </Button>
        </form>
      </section>

      <section
        aria-labelledby="filter-availability"
        className="border-t border-line pt-5"
      >
        <h2
          id="filter-availability"
          className="text-xs font-semibold text-plum"
        >
          التوفر
        </h2>
        <label className="mt-2.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/60 px-3 py-2.5">
          <span className="text-xs text-plum/80">المتوفر بس</span>
          <input
            type="checkbox"
            checked={value.available}
            onChange={(event) =>
              onChange({ available: event.target.checked })
            }
            className="size-4 accent-plum"
          />
        </label>
      </section>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onClear}
        className="w-full"
      >
        <RotateCcw aria-hidden="true" />
        مسح كل الفلاتر
      </Button>
    </div>
  );
}
