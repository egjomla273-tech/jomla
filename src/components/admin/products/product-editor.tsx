"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  Loader2,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { slugify } from "@/lib/slug";
import { productInputSchema } from "@/server/validation";
import { useAdminToast } from "@/components/admin/toast";
import {
  ProductImageManager,
  type EditableImage,
} from "@/components/admin/products/product-image-manager";
import {
  ProductVariantsEditor,
  type EditableVariant,
} from "@/components/admin/products/product-variants-editor";
import type { AdminProductDetailDto } from "@/server/admin-catalog";

type ProductEditorProps = {
  mode: "create" | "edit";
  product?: AdminProductDetailDto;
  categories: Array<{ id: string; name: string; isActive?: boolean }>;
};

type FormState = {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  detailsText: string;
  price: string;
  compareAtPrice: string;
  sku: string;
  stockQuantity: string;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  badge: string;
  tagsText: string;
  rating: string;
  reviewCount: string;
  images: EditableImage[];
  variants: EditableVariant[];
};

function buildInitialState(
  mode: "create" | "edit",
  product: AdminProductDetailDto | undefined,
  categories: ProductEditorProps["categories"],
): FormState {
  if (mode === "edit" && product) {
    return {
      name: product.name,
      slug: product.slug,
      categoryId: product.categoryId,
      description: product.description,
      detailsText: product.details.join("\n"),
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice === null ? "" : String(product.compareAtPrice),
      sku: product.sku,
      stockQuantity: String(product.stockQuantity),
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      isBestSeller: product.isBestSeller,
      isNewArrival: product.isNewArrival,
      badge: product.badge,
      tagsText: product.tags.join("، "),
      rating: product.rating ? String(product.rating) : "",
      reviewCount: product.reviewCount ? String(product.reviewCount) : "",
      images: product.images.map((image) => ({
        key: image.id,
        url: image.url,
        storageKey: image.storageKey,
        alt: image.alt,
      })),
      variants: product.variants.map((variant) => ({
        key: variant.id,
        id: variant.id,
        name: variant.name,
        value: variant.value,
        sku: variant.sku,
        price: variant.price === null ? "" : String(variant.price),
        stock: String(variant.stock),
        isActive: variant.isActive,
      })),
    };
  }

  return {
    name: "",
    slug: "",
    categoryId: categories[0]?.id ?? "",
    description: "",
    detailsText: "",
    price: "",
    compareAtPrice: "",
    sku: "",
    stockQuantity: "0",
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    badge: "",
    tagsText: "",
    rating: "",
    reviewCount: "",
    images: [],
    variants: [],
  };
}

function toNumber(value: string) {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function splitLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitTags(value: string) {
  return [...new Set(
    value
      .split(/[,،\n]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
  )];
}

export function ProductEditor({
  mode,
  product,
  categories,
}: ProductEditorProps) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(mode, product, categories),
  );
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const variantsStock = useMemo(
    () =>
      form.variants.reduce(
        (total, variant) => total + (Number(variant.stock) || 0),
        0,
      ),
    [form.variants],
  );

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleNameChange(value: string) {
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: slugTouched ? previous.slug : value.trim() ? slugify(value) : "",
    }));
  }

  function validateLocally() {
    const nextErrors: Record<string, string> = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "اسم المنتج مطلوب (حرفان على الأقل).";
    }
    if (!form.slug.trim()) {
      nextErrors.slug = "رابط المنتج مطلوب.";
    }
    if (!form.categoryId) {
      nextErrors.categoryId = "اختاري فئة للمنتج.";
    }
    if (form.description.trim().length < 10) {
      nextErrors.description = "الوصف قصير جدًا (١٠ أحرف على الأقل).";
    }
    if (!Number.isFinite(toNumber(form.price)) || toNumber(form.price) < 0) {
      nextErrors.price = "أدخلي سعرًا صالحًا غير سالب.";
    }
    if (
      form.compareAtPrice.trim() &&
      (!Number.isFinite(toNumber(form.compareAtPrice)) ||
        toNumber(form.compareAtPrice) < 0)
    ) {
      nextErrors.compareAtPrice = "سعر المقارنة غير صالح.";
    }
    if (
      !Number.isInteger(Number(form.stockQuantity)) ||
      Number(form.stockQuantity) < 0
    ) {
      nextErrors.stockQuantity = "أدخلي كمية صحيحة غير سالبة.";
    }
    if (
      form.rating.trim() &&
      (!Number.isFinite(toNumber(form.rating)) ||
        toNumber(form.rating) < 0 ||
        toNumber(form.rating) > 5)
    ) {
      nextErrors.rating = "التقييم بين ٠ و٥.";
    }
    if (
      form.reviewCount.trim() &&
      (!Number.isInteger(Number(form.reviewCount)) ||
        Number(form.reviewCount) < 0)
    ) {
      nextErrors.reviewCount = "عدد المراجعات يجب أن يكون صحيحًا غير سالب.";
    }

    const seenVariants = new Set<string>();
    form.variants.forEach((variant, index) => {
      if (!variant.name.trim()) {
        nextErrors[`variants.${index}.name`] = "اسم الخيار مطلوب.";
      }
      if (!variant.value.trim()) {
        nextErrors[`variants.${index}.value`] = "قيمة الخيار مطلوبة.";
      }
      if (
        !Number.isInteger(Number(variant.stock)) ||
        Number(variant.stock) < 0
      ) {
        nextErrors[`variants.${index}.stock`] = "مخزون الخيار غير صالح.";
      }
      if (
        variant.price.trim() &&
        (!Number.isFinite(toNumber(variant.price)) ||
          toNumber(variant.price) < 0)
      ) {
        nextErrors[`variants.${index}.price`] = "سعر الخيار غير صالح.";
      }
      const signature = `${variant.name.trim()}::${variant.value.trim()}`;
      if (
        variant.name.trim() &&
        variant.value.trim() &&
        seenVariants.has(signature)
      ) {
        nextErrors[`variants.${index}.value`] =
          "لا يمكن تكرار نفس اسم وقيمة الخيار.";
      }
      seenVariants.add(signature);
    });

    return nextErrors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setErrors({});
    setSummary([]);

    const localErrors = validateLocally();
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      setSummary(Object.values(localErrors).slice(0, 8));
      notify("راجعي الحقول المظللة قبل الحفظ.", "error");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      categoryId: form.categoryId,
      description: form.description.trim(),
      details: splitLines(form.detailsText),
      price: toNumber(form.price),
      compareAtPrice: form.compareAtPrice.trim()
        ? toNumber(form.compareAtPrice)
        : null,
      sku: form.sku.trim(),
      stockQuantity: form.variants.length
        ? variantsStock
        : Number(form.stockQuantity),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      isNewArrival: form.isNewArrival,
      badge: form.badge.trim(),
      tags: splitTags(form.tagsText),
      rating: form.rating.trim() ? toNumber(form.rating) : undefined,
      reviewCount: form.reviewCount.trim()
        ? Number(form.reviewCount)
        : undefined,
      images: form.images.map((image) => ({
        url: image.url,
        storageKey: image.storageKey,
        alt: image.alt.trim() || form.name.trim(),
      })),
      variants: form.variants.map((variant) => ({
        id: variant.id,
        name: variant.name.trim(),
        value: variant.value.trim(),
        sku: variant.sku.trim(),
        price: variant.price.trim() ? toNumber(variant.price) : null,
        stock: Number(variant.stock),
        isActive: variant.isActive,
      })),
    };

    const parsed = productInputSchema.safeParse(payload);

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        if (!nextErrors[path]) nextErrors[path] = issue.message;
      }
      setErrors(nextErrors);
      setSummary(parsed.error.issues.map((issue) => issue.message).slice(0, 8));
      notify("بيانات غير صالحة. راجعي الحقول المظللة.", "error");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${product?.id}`,
        {
          method: mode === "create" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        },
      );

      const data = (await response.json().catch(() => null)) as {
        id?: string;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      } | null;

      if (!response.ok) {
        if (data?.issues?.length) {
          const nextErrors: Record<string, string> = {};
          for (const issue of data.issues) {
            if (!nextErrors[issue.path]) nextErrors[issue.path] = issue.message;
          }
          setErrors(nextErrors);
          setSummary(data.issues.map((issue) => issue.message).slice(0, 8));
        }
        setFormError(data?.error ?? "تعذّر حفظ المنتج.");
        notify(data?.error ?? "تعذّر حفظ المنتج.", "error");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (mode === "create" && data?.id) {
        notify("تم إنشاء المنتج بنجاح.", "success");
        router.replace(`/admin/products/${data.id}/edit`);
        return;
      }

      notify("تم حفظ التعديلات.", "success");
      router.refresh();
    } catch {
      setFormError("تعذّر الاتصال بالخادم. حاولي مرة أخرى.");
      notify("تعذّر الاتصال بالخادم.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (path: string) => errors[path];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-plum"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            العودة إلى المنتجات
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-plum sm:text-3xl">
            {mode === "create" ? "إضافة منتج" : "تعديل منتج"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {mode === "create"
              ? "املئي البيانات الأساسية ثم احفظي المنتج لإضافة الصور والخيارات."
              : `تحديث بيانات «${product?.name ?? ""}»`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {mode === "edit" && product ? (
            <Button asChild variant="outline">
              <Link
                href={`/products/${product.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <Eye aria-hidden="true" />
                عرض في المتجر
              </Link>
            </Button>
          ) : null}
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {submitting ? "جارٍ الحفظ…" : "حفظ المنتج"}
          </Button>
        </div>
      </div>

      {formError || summary.length ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#a2434f]/30 bg-[#a2434f]/5 px-4 py-3 text-sm text-[#7c3039]"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="size-4" aria-hidden="true" />
            {formError ?? "راجعي البيانات التالية:"}
          </div>
          {summary.length ? (
            <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
              {summary.map((message, index) => (
                <li key={`${message}-${index}`}>{message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <section
        aria-labelledby="product-basic-heading"
        className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
      >
        <h2
          id="product-basic-heading"
          className="text-sm font-bold text-plum"
        >
          البيانات الأساسية
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            label="اسم المنتج"
            htmlFor="product-name"
            error={fieldError("name")}
            className="sm:col-span-2"
          >
            <Input
              id="product-name"
              value={form.name}
              onChange={(event) => handleNameChange(event.target.value)}
              maxLength={200}
              required
              placeholder="مثال: باليت ظلال ناعم"
            />
          </Field>

          <Field
            label="رابط المنتج (Slug)"
            htmlFor="product-slug"
            error={fieldError("slug")}
            hint="حروف إنجليزية صغيرة وأرقام وشرطات. يُولَّد تلقائيًا من الاسم."
          >
            <div className="flex gap-2">
              <Input
                id="product-slug"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setField("slug", event.target.value);
                }}
                maxLength={120}
                dir="ltr"
                placeholder="soft-shadow-palette"
                required
              />
              <Button
                type="button"
                variant="white"
                size="icon"
                onClick={() => {
                  setSlugTouched(true);
                  setField("slug", slugify(form.name));
                }}
                title="توليد الرابط من الاسم"
                aria-label="توليد الرابط من الاسم"
              >
                <Sparkles aria-hidden="true" />
              </Button>
            </div>
          </Field>

          <Field
            label="الفئة"
            htmlFor="product-category"
            error={fieldError("categoryId")}
          >
            <Select
              id="product-category"
              value={form.categoryId}
              onChange={(event) => setField("categoryId", event.target.value)}
              required
            >
              <option value="">اختاري فئة</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive === false ? " (غير مفعّلة)" : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="الوصف"
            htmlFor="product-description"
            error={fieldError("description")}
            className="sm:col-span-2"
          >
            <Textarea
              id="product-description"
              value={form.description}
              onChange={(event) => setField("description", event.target.value)}
              maxLength={5000}
              rows={4}
              required
              placeholder="وصف مختصر وواضح للمنتج…"
            />
          </Field>

          <Field
            label="التفاصيل"
            htmlFor="product-details"
            hint="كل سطر يظهر كنقطة في صفحة المنتج."
            className="sm:col-span-2"
          >
            <Textarea
              id="product-details"
              value={form.detailsText}
              onChange={(event) => setField("detailsText", event.target.value)}
              rows={4}
              placeholder={"تركيبة خفيفة\nيدوم حتى ٨ ساعات"}
            />
          </Field>

          <Field label="الوسوم" htmlFor="product-tags" hint="افصلي بينها بفاصلة.">
            <Input
              id="product-tags"
              value={form.tagsText}
              onChange={(event) => setField("tagsText", event.target.value)}
              placeholder="ميك أب، هدايا"
            />
          </Field>

          <Field label="شارة مخصصة" htmlFor="product-badge" hint="اختياري">
            <Input
              id="product-badge"
              value={form.badge}
              onChange={(event) => setField("badge", event.target.value)}
              maxLength={60}
              placeholder="وصل حديثًا"
            />
          </Field>
        </div>
      </section>

      <section
        aria-labelledby="product-pricing-heading"
        className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
      >
        <h2
          id="product-pricing-heading"
          className="text-sm font-bold text-plum"
        >
          السعر والمخزون والنشر
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            label="السعر (ج.م)"
            htmlFor="product-price"
            error={fieldError("price")}
          >
            <Input
              id="product-price"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(event) => setField("price", event.target.value)}
              dir="ltr"
              required
            />
          </Field>

          <Field
            label="سعر المقارنة / قبل الخصم"
            htmlFor="product-compare-price"
            error={fieldError("compareAtPrice")}
            hint="اتركيه فارغًا إن لم يوجد خصم."
          >
            <Input
              id="product-compare-price"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={form.compareAtPrice}
              onChange={(event) =>
                setField("compareAtPrice", event.target.value)
              }
              dir="ltr"
            />
          </Field>

          <Field
            label="رمز SKU"
            htmlFor="product-sku"
            error={fieldError("sku")}
            hint="اختياري — يجب ألا يتكرر."
          >
            <Input
              id="product-sku"
              value={form.sku}
              onChange={(event) => setField("sku", event.target.value)}
              maxLength={80}
              dir="ltr"
            />
          </Field>

          <Field
            label="الكمية في المخزون"
            htmlFor="product-stock"
            error={fieldError("stockQuantity")}
            hint={
              form.variants.length
                ? "تُحسب تلقائيًا من مخزون الخيارات."
                : "لا يمكن أن تكون سالبة."
            }
          >
            <Input
              id="product-stock"
              type="number"
              inputMode="numeric"
              min={0}
              max={1_000_000}
              step={1}
              value={
                form.variants.length
                  ? String(variantsStock)
                  : form.stockQuantity
              }
              onChange={(event) =>
                setField("stockQuantity", event.target.value)
              }
              disabled={form.variants.length > 0}
              dir="ltr"
            />
          </Field>

          <Field label="حالة النشر" htmlFor="product-status">
            <Select
              id="product-status"
              value={form.isActive ? "active" : "inactive"}
              onChange={(event) =>
                setField("isActive", event.target.value === "active")
              }
            >
              <option value="active">منشور — يظهر في المتجر</option>
              <option value="inactive">مسودة — مخفي عن المتجر</option>
            </Select>
          </Field>

          <Field
            label="التقييم"
            htmlFor="product-rating"
            error={fieldError("rating")}
            hint="من ٠ إلى ٥ (اختياري)."
          >
            <Input
              id="product-rating"
              type="number"
              min={0}
              max={5}
              step="0.1"
              value={form.rating}
              onChange={(event) => setField("rating", event.target.value)}
              dir="ltr"
            />
          </Field>

          <Field
            label="عدد المراجعات"
            htmlFor="product-reviews"
            error={fieldError("reviewCount")}
          >
            <Input
              id="product-reviews"
              type="number"
              min={0}
              step={1}
              value={form.reviewCount}
              onChange={(event) => setField("reviewCount", event.target.value)}
              dir="ltr"
            />
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4">
          {[
            { key: "isFeatured" as const, label: "منتج مميز" },
            { key: "isBestSeller" as const, label: "الأكثر مبيعًا" },
            { key: "isNewArrival" as const, label: "وصل حديثًا" },
          ].map((flag) => (
            <label
              key={flag.key}
              className="flex items-center gap-2 text-xs text-plum"
            >
              <input
                type="checkbox"
                checked={form[flag.key]}
                onChange={(event) => setField(flag.key, event.target.checked)}
                className="size-4 accent-plum"
              />
              {flag.label}
            </label>
          ))}
        </div>
      </section>

      <ProductImageManager
        images={form.images}
        productName={form.name}
        onChange={(images) => setField("images", images)}
      />

      <ProductVariantsEditor
        variants={form.variants}
        onChange={(variants) => setField("variants", variants)}
      />

      <div className="flex flex-wrap items-center justify-end gap-2 rounded-[1.5rem] border border-line bg-white/70 p-4">
        <Button asChild variant="outline">
          <Link href="/admin/products">إلغاء</Link>
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Save aria-hidden="true" />
          )}
          {submitting
            ? "جارٍ الحفظ…"
            : mode === "create"
              ? "إنشاء المنتج"
              : "حفظ التعديلات"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-medium text-plum"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-[0.66rem] text-[#a2434f]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className={cn("mt-1 text-[0.66rem] leading-relaxed text-muted")}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
