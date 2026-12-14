/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import {
  ImagePlus,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminToast } from "@/components/admin/toast";

export type EditableCategoryImage = {
  url: string;
  storageKey: string;
};

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

type CategoryImageFieldProps = {
  value: EditableCategoryImage | null;
  categoryName: string;
  onChange: (value: EditableCategoryImage | null) => void;
};

export function CategoryImageField({
  value,
  categoryName,
  onChange,
}: CategoryImageFieldProps) {
  const { notify } = useAdminToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      notify(
        "نوع الصورة مش مدعوم. المسموح: JPG أو PNG أو WebP أو AVIF أو GIF.",
        "error",
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      notify("حجم الصورة أكبر من ٥ ميجابايت.", "error");
      return;
    }

    setUploading(true);
    try {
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
        notify(data?.error ?? "معرفناش نرفع الصورة.", "error");
        return;
      }

      onChange({ url: data.url, storageKey: data.key ?? "" });
      notify("اترفعت صورة الفئة.", "success");
    } catch {
      notify("معرفناش نوصل للسيرفر وإحنا بنرفع الصورة.", "error");
    } finally {
      setUploading(false);
    }
  }

  function addUrl() {
    const nextUrl = urlDraft.trim();
    if (!/^(https?:\/\/|\/)[^\s]+$/i.test(nextUrl) || /^data:/i.test(nextUrl)) {
      notify("اكتبي رابط صورة يبدأ بـ https:// أو /.", "error");
      return;
    }

    onChange({ url: nextUrl, storageKey: "" });
    setUrlDraft("");
    notify("اتضاف رابط الصورة.", "success");
  }

  return (
    <section
      aria-labelledby="category-image-heading"
      className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="category-image-heading" className="text-sm font-bold text-plum">
            صورة الفئة
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            صورة واحدة بتظهر في بطاقة الفئة وصفحتها. الحد الأقصى ٥ ميجابايت
            (JPG، PNG، WebP، AVIF، GIF).
          </p>
        </div>
        <span className="rounded-full bg-cream px-3 py-1 text-[0.65rem] text-muted">
          {value ? "صورة محددة" : "بدون صورة"}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row">
        <div className="relative grid aspect-[4/3] w-full shrink-0 place-items-center overflow-hidden rounded-2xl bg-pink/40 sm:w-52">
          {value ? (
            <img
              src={value.url}
              alt={`معاينة صورة ${categoryName || "الفئة"}`}
              className="size-full object-cover"
            />
          ) : (
            <span className="flex flex-col items-center gap-2 px-4 text-center text-xs text-muted">
              <ImagePlus className="size-6" aria-hidden="true" />
              لسه مفيش صورة
            </span>
          )}
          {uploading ? (
            <span className="absolute inset-0 grid place-items-center bg-plum/30 backdrop-blur-[1px]">
              <Loader2
                className="size-5 animate-spin text-cream"
                aria-hidden="true"
              />
            </span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="sr-only"
            id="category-image-upload"
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
          <label htmlFor="category-image-upload" className="sr-only">
            اختيار صورة الفئة
          </label>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : value ? (
                <RefreshCw aria-hidden="true" />
              ) : (
                <UploadCloud aria-hidden="true" />
              )}
              {value ? "استبدال الصورة" : "رفع صورة"}
            </Button>

            {value ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onChange(null);
                  notify("الصورة هتتحذف لما تحفظي.", "success");
                }}
                className="text-[#a2434f] hover:bg-[#a2434f]/10"
              >
                <Trash2 aria-hidden="true" />
                إزالة الصورة
              </Button>
            ) : null}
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
              placeholder="أو ضيفي رابط صورة https://…"
              className="h-10 rounded-xl text-xs"
              dir="ltr"
              aria-label="رابط صورة الفئة"
            />
            <Button type="button" variant="white" size="sm" onClick={addUrl}>
              <Link2 aria-hidden="true" />
              إضافة الرابط
            </Button>
          </div>

          {value ? (
            <p
              className="mt-2 truncate text-[0.6rem] text-muted"
              dir="ltr"
              title={value.url}
            >
              {value.url}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
