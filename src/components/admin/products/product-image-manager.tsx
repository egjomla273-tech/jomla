/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Link2,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminToast } from "@/components/admin/toast";

export type EditableImage = {
  key: string;
  url: string;
  storageKey: string;
  alt: string;
};

type ProductImageManagerProps = {
  images: EditableImage[];
  productName: string;
  onChange: (images: EditableImage[]) => void;
};

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function makeKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `image-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ProductImageManager({
  images,
  productName,
  onChange,
}: ProductImageManagerProps) {
  const { notify } = useAdminToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const [uploading, setUploading] = useState(0);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;

    const selected = Array.from(files);
    if (fileInputRef.current) fileInputRef.current.value = "";

    for (const file of selected) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        notify("نوع صورة غير مدعوم. المسموح: JPG أو PNG أو WebP أو AVIF أو GIF.", "error");
        return;
      }
      if (file.size > MAX_BYTES) {
        notify("حجم الصورة يتجاوز ٥ ميجابايت.", "error");
        return;
      }
    }

    setUploading(selected.length);
    const uploaded: EditableImage[] = [];

    try {
      for (const file of selected) {
        const form = new FormData();
        form.append("file", file);

        const response = await fetch("/api/admin/uploads", {
          method: "POST",
          body: form,
        });
        const data = (await response.json().catch(() => null)) as {
          key?: string;
          url?: string;
          error?: string;
        } | null;

        if (!response.ok || !data?.url) {
          notify(data?.error ?? "تعذّر رفع الصورة.", "error");
          break;
        }

        uploaded.push({
          key: makeKey(),
          url: data.url,
          storageKey: data.key ?? "",
          alt: productName,
        });
      }
    } catch {
      notify("تعذّر الاتصال بالخادم أثناء رفع الصورة.", "error");
    } finally {
      setUploading(0);
    }

    if (uploaded.length) {
      onChange([...images, ...uploaded]);
      notify(
        uploadsMessage(uploaded.length),
        "success",
      );
    }
  }

  function addUrl() {
    const value = urlDraft.trim();
    if (!/^(https?:\/\/|\/)[^\s]+$/i.test(value) || /^data:/i.test(value)) {
      notify("أدخلي رابط صورة يبدأ بـ https:// أو /.", "error");
      return;
    }

    onChange([
      ...images,
      { key: makeKey(), url: value, storageKey: "", alt: productName },
    ]);
    setUrlDraft("");
  }

  function update(index: number, patch: Partial<EditableImage>) {
    onChange(
      images.map((image, itemIndex) =>
        itemIndex === index ? { ...image, ...patch } : image,
      ),
    );
  }

  function remove(index: number) {
    onChange(images.filter((_, itemIndex) => itemIndex !== index));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <section
      aria-labelledby="product-images-heading"
      className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="product-images-heading"
            className="text-sm font-bold text-plum"
          >
            صور المنتج
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            الصورة الأولى هي الرئيسية. يمكنك رفع حتى ٥ ميجابايت للصورة (JPG،
            PNG، WebP، AVIF، GIF) أو إضافة رابط.
          </p>
        </div>
        <span className="rounded-full bg-cream px-3 py-1 text-[0.65rem] text-muted">
          {images.length} صورة
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple
          className="sr-only"
          id="product-image-upload"
          onChange={(event) => handleFiles(event.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading > 0}
        >
          {uploading > 0 ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud aria-hidden="true" />
          )}
          {uploading > 0 ? `جارٍ رفع ${uploading}…` : "رفع صور"}
        </Button>
        <label htmlFor="product-image-upload" className="sr-only">
          اختيار صور المنتج
        </label>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Input
          value={urlDraft}
          onChange={(event) => setUrlDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addUrl();
            }
          }}
          placeholder="أو أضيفي رابط صورة https://…"
          className="h-10 rounded-xl text-xs"
          dir="ltr"
          aria-label="رابط صورة المنتج"
        />
        <Button type="button" variant="white" size="sm" onClick={addUrl}>
          <Link2 aria-hidden="true" />
          إضافة الرابط
        </Button>
      </div>

      {images.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-8 text-center">
          <ImagePlus className="size-6 text-muted" aria-hidden="true" />
          <p className="mt-2 text-xs text-muted">
            لا توجد صور بعد. ارفعي صورة واحدة على الأقل ليظهر المنتج بشكل أفضل.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {images.map((image, index) => (
            <li
              key={image.key}
              className="rounded-2xl border border-line bg-cream/40 p-2.5"
            >
              <div className="flex gap-3">
                <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-pink/40">
                  <img
                    src={image.url}
                    alt={image.alt || productName}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                  {index === 0 ? (
                    <span className="absolute inset-x-1 bottom-1 rounded-full bg-plum/85 px-1.5 py-0.5 text-center text-[0.55rem] font-semibold text-cream">
                      رئيسية
                    </span>
                  ) : null}
                </span>

                <div className="min-w-0 flex-1">
                  <label className="block">
                    <span className="mb-1 block text-[0.62rem] text-muted">
                      نص بديل (Alt)
                    </span>
                    <Input
                      value={image.alt}
                      onChange={(event) =>
                        update(index, { alt: event.target.value })
                      }
                      className="h-8 rounded-lg px-2.5 text-[0.7rem]"
                      maxLength={200}
                      placeholder={productName}
                    />
                  </label>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span
                      className="truncate text-[0.58rem] text-muted"
                      dir="ltr"
                      title={image.url}
                    >
                      {image.url}
                    </span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        aria-label="نقل الصورة لأعلى"
                        className="grid size-7 place-items-center rounded-full text-plum/70 transition-colors hover:bg-white disabled:opacity-30"
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === images.length - 1}
                        aria-label="نقل الصورة لأسفل"
                        className="grid size-7 place-items-center rounded-full text-plum/70 transition-colors hover:bg-white disabled:opacity-30"
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        aria-label="إزالة الصورة"
                        className="grid size-7 place-items-center rounded-full text-[#a2434f] transition-colors hover:bg-[#a2434f]/10"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function uploadsMessage(count: number) {
  return count === 1 ? "تم رفع الصورة." : `تم رفع ${count} صور.`;
}
