"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type EditableVariant = {
  key: string;
  id?: string;
  name: string;
  value: string;
  sku: string;
  price: string;
  stock: string;
  isActive: boolean;
};

type ProductVariantsEditorProps = {
  variants: EditableVariant[];
  onChange: (variants: EditableVariant[]) => void;
};

function makeKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `variant-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ProductVariantsEditor({
  variants,
  onChange,
}: ProductVariantsEditorProps) {
  function update(index: number, patch: Partial<EditableVariant>) {
    onChange(
      variants.map((variant, itemIndex) =>
        itemIndex === index ? { ...variant, ...patch } : variant,
      ),
    );
  }

  function remove(index: number) {
    onChange(variants.filter((_, itemIndex) => itemIndex !== index));
  }

  function add() {
    onChange([
      ...variants,
      {
        key: makeKey(),
        name: "",
        value: "",
        sku: "",
        price: "",
        stock: "0",
        isActive: true,
      },
    ]);
  }

  const totalStock = variants.reduce(
    (total, variant) => total + (Number(variant.stock) || 0),
    0,
  );

  return (
    <section
      aria-labelledby="product-variants-heading"
      className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="product-variants-heading"
            className="text-sm font-bold text-plum"
          >
            خيارات المنتج (Variants)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            أضيفي خيارات مثل المقاس أو اللون. عند وجود خيارات يصبح إجمالي
            المخزون مجموع مخزون الخيارات تلقائيًا.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus aria-hidden="true" />
          إضافة خيار
        </Button>
      </div>

      {variants.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-6 text-center text-xs text-muted">
          لا توجد خيارات. المنتج يُدار بمخزون واحد.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          <div className="hidden gap-2 px-1 text-[0.62rem] text-muted lg:grid lg:grid-cols-[1fr_1fr_1fr_0.8fr_0.7fr_auto_auto]">
            <span>اسم الخيار</span>
            <span>القيمة</span>
            <span>SKU</span>
            <span>السعر (ج.م)</span>
            <span>المخزون</span>
            <span>مفعّل</span>
            <span />
          </div>

          {variants.map((variant, index) => (
            <div
              key={variant.key}
              className="grid grid-cols-1 gap-2 rounded-2xl border border-line bg-cream/40 p-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_0.8fr_0.7fr_auto_auto] lg:items-center"
            >
              <label className="block">
                <span className="mb-1 block text-[0.6rem] text-muted lg:sr-only">
                  اسم الخيار
                </span>
                <Input
                  value={variant.name}
                  onChange={(event) =>
                    update(index, { name: event.target.value })
                  }
                  placeholder="اللون"
                  maxLength={80}
                  className="h-9 rounded-lg px-2.5 text-xs"
                  aria-label={`اسم الخيار ${index + 1}`}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[0.6rem] text-muted lg:sr-only">
                  القيمة
                </span>
                <Input
                  value={variant.value}
                  onChange={(event) =>
                    update(index, { value: event.target.value })
                  }
                  placeholder="أحمر"
                  maxLength={80}
                  className="h-9 rounded-lg px-2.5 text-xs"
                  aria-label={`قيمة الخيار ${index + 1}`}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[0.6rem] text-muted lg:sr-only">
                  SKU
                </span>
                <Input
                  value={variant.sku}
                  onChange={(event) =>
                    update(index, { sku: event.target.value })
                  }
                  placeholder="اختياري"
                  maxLength={80}
                  className="h-9 rounded-lg px-2.5 text-xs"
                  dir="ltr"
                  aria-label={`رمز SKU للخيار ${index + 1}`}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[0.6rem] text-muted lg:sr-only">
                  السعر
                </span>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={variant.price}
                  onChange={(event) =>
                    update(index, { price: event.target.value })
                  }
                  placeholder="سعر المنتج"
                  className="h-9 rounded-lg px-2.5 text-xs"
                  dir="ltr"
                  aria-label={`سعر الخيار ${index + 1}`}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[0.6rem] text-muted lg:sr-only">
                  المخزون
                </span>
                <Input
                  type="number"
                  min={0}
                  max={1_000_000}
                  step={1}
                  value={variant.stock}
                  onChange={(event) =>
                    update(index, { stock: event.target.value })
                  }
                  className="h-9 rounded-lg px-2.5 text-xs"
                  dir="ltr"
                  aria-label={`مخزون الخيار ${index + 1}`}
                />
              </label>

              <label className="flex items-center justify-center gap-1.5 pt-1 text-[0.65rem] text-plum lg:pt-0">
                <input
                  type="checkbox"
                  checked={variant.isActive}
                  onChange={(event) =>
                    update(index, { isActive: event.target.checked })
                  }
                  className="size-4 accent-plum"
                  aria-label={`تفعيل الخيار ${index + 1}`}
                />
                مفعّل
              </label>

              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`حذف الخيار ${index + 1}`}
                className="mx-auto grid size-8 place-items-center rounded-full text-[#a2434f] transition-colors hover:bg-[#a2434f]/10"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}

          <p className="px-1 text-[0.65rem] text-muted">
            إجمالي مخزون الخيارات:{" "}
            <span className="font-semibold text-plum">{totalStock}</span>
          </p>
        </div>
      )}
    </section>
  );
}
