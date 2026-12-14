"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { useAdminToast } from "@/components/admin/toast";
import { cn } from "@/lib/utils";

type StockEditorProps = {
  productId: string;
  productName: string;
  stock: number;
  hasVariants: boolean;
};

export function StockEditor({
  productId,
  productName,
  stock,
  hasVariants,
}: StockEditorProps) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [value, setValue] = useState(String(stock));
  const [synced, setSynced] = useState(stock);
  const [saving, setSaving] = useState(false);

  if (synced !== stock) {
    setSynced(stock);
    setValue(String(stock));
  }

  const dirty = value !== String(stock);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(value);

    if (!Number.isInteger(quantity) || quantity < 0) {
      notify("الكمية لازم تكون عدد صحيح مش بالسالب.", "error");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        `/api/admin/products/${productId}/stock`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stockQuantity: quantity }),
        },
      );

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        notify(data?.error ?? "معرفناش نحدّث المخزون.", "error");
        return;
      }

      notify(`اتحدّث مخزون ${productName}.`, "success");
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (hasVariants) {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-sm text-plum"
        title="المخزون محسوب من خيارات المنتج. عدّليه من صفحة التعديل."
      >
        {new Intl.NumberFormat("ar-EG").format(stock)}
        <span className="text-[0.62rem] text-muted">(خيارات)</span>
      </span>
    );
  }

  return (
    <form onSubmit={save} className="inline-flex items-center gap-1">
      <label className="sr-only" htmlFor={`stock-${productId}`}>
        مخزون {productName}
      </label>
      <input
        id={`stock-${productId}`}
        type="number"
        inputMode="numeric"
        min={0}
        max={1_000_000}
        step={1}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className={cn(
          "h-9 w-16 rounded-xl border border-line bg-white px-2 text-center text-sm text-plum focus:border-plum/40 focus:outline-none",
          dirty && "border-plum/40",
        )}
        aria-label={`كمية مخزون ${productName}`}
      />
      {dirty ? (
        <button
          type="submit"
          disabled={saving}
          className="grid size-8 place-items-center rounded-full bg-plum text-cream transition-colors hover:bg-plum/90 disabled:opacity-60"
          aria-label={`حفظ مخزون ${productName}`}
          title="حفظ الكمية"
        >
          {saving ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-3.5" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </form>
  );
}
