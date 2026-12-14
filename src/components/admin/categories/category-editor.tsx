"use client";

import { useState } from "react";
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
import { categoryInputSchema } from "@/server/validation";
import { useAdminToast } from "@/components/admin/toast";
import {
  CategoryImageField,
  type EditableCategoryImage,
} from "@/components/admin/categories/category-image-field";
import type { AdminCategoryDetailDto } from "@/server/admin-catalog";

type CategoryEditorProps = {
  mode: "create" | "edit";
  category?: AdminCategoryDetailDto;
};

type FormState = {
  name: string;
  slug: string;
  description: string;
  image: EditableCategoryImage | null;
  imageAlt: string;
  isActive: boolean;
  sortOrder: string;
};

function buildInitialState(
  mode: "create" | "edit",
  category: AdminCategoryDetailDto | undefined,
): FormState {
  if (mode === "edit" && category) {
    return {
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.imageUrl
        ? {
            url: category.imageUrl,
            storageKey: category.imageStorageKey,
          }
        : null,
      imageAlt: category.imageAlt,
      isActive: category.isActive,
      sortOrder: String(category.sortOrder),
    };
  }

  return {
    name: "",
    slug: "",
    description: "",
    image: null,
    imageAlt: "",
    isActive: true,
    sortOrder: "0",
  };
}

export function CategoryEditor({ mode, category }: CategoryEditorProps) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(mode, category),
  );
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleNameChange(value: string) {
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: slugTouched
        ? previous.slug
        : value.trim()
          ? slugify(value, "category")
          : "",
    }));
  }

  function validateLocally() {
    const nextErrors: Record<string, string> = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "اسم الفئة مطلوب (حرفان على الأقل).";
    }
    if (!form.slug.trim()) {
      nextErrors.slug = "رابط الفئة مطلوب.";
    }
    if (
      !Number.isInteger(Number(form.sortOrder)) ||
      Number(form.sortOrder) < 0 ||
      Number(form.sortOrder) > 9999
    ) {
      nextErrors.sortOrder = "ترتيب العرض رقم صحيح بين ٠ و٩٩٩٩.";
    }
    if (form.imageAlt.trim().length > 200) {
      nextErrors.imageAlt = "النص البديل يجب ألا يتجاوز ٢٠٠ حرف.";
    }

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
      description: form.description.trim(),
      image: form.image?.url ?? "",
      imageAlt:
        form.imageAlt.trim() || (form.image ? form.name.trim() : ""),
      imageStorageKey: form.image?.storageKey ?? "",
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder),
    };

    const parsed = categoryInputSchema.safeParse(payload);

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
          ? "/api/admin/categories"
          : `/api/admin/categories/${category?.id}`,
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
        setFormError(data?.error ?? "تعذّر حفظ الفئة.");
        notify(data?.error ?? "تعذّر حفظ الفئة.", "error");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (mode === "create" && data?.id) {
        notify("تم إنشاء الفئة بنجاح.", "success");
        router.replace(`/admin/categories/${data.id}/edit`);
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
            href="/admin/categories"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-plum"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            العودة إلى الفئات
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-plum sm:text-3xl">
            {mode === "create" ? "إضافة فئة" : "تعديل فئة"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {mode === "create"
              ? "أضيفي بيانات الفئة وصورتها، وستظهر فورًا في نماذج إضافة المنتجات."
              : `تحديث بيانات «${category?.name ?? ""}»`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/products">إدارة المنتجات</Link>
          </Button>
          {mode === "edit" && category?.isActive ? (
            <Button asChild variant="outline">
              <Link
                href={`/categories/${category.slug}`}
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
            {submitting ? "جارٍ الحفظ…" : "حفظ الفئة"}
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
        aria-labelledby="category-basic-heading"
        className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
      >
        <h2
          id="category-basic-heading"
          className="text-sm font-bold text-plum"
        >
          البيانات الأساسية
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            label="اسم الفئة"
            htmlFor="category-name"
            error={fieldError("name")}
          >
            <Input
              id="category-name"
              value={form.name}
              onChange={(event) => handleNameChange(event.target.value)}
              maxLength={120}
              required
              placeholder="مثال: ميك أب"
            />
          </Field>

          <Field
            label="رابط الفئة (Slug)"
            htmlFor="category-slug"
            error={fieldError("slug")}
            hint="حروف إنجليزية صغيرة وأرقام وشرطات. يُولَّد تلقائيًا من الاسم."
          >
            <div className="flex gap-2">
              <Input
                id="category-slug"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setField("slug", event.target.value);
                }}
                maxLength={120}
                dir="ltr"
                placeholder="makeup"
                required
              />
              <Button
                type="button"
                variant="white"
                size="icon"
                onClick={() => {
                  setSlugTouched(true);
                  setField("slug", slugify(form.name, "category"));
                }}
                title="توليد الرابط من الاسم"
                aria-label="توليد الرابط من الاسم"
              >
                <Sparkles aria-hidden="true" />
              </Button>
            </div>
          </Field>

          <Field
            label="الوصف"
            htmlFor="category-description"
            error={fieldError("description")}
            className="sm:col-span-2"
            hint="يظهر في بطاقة الفئة وصفحتها في المتجر. اختياري."
          >
            <Textarea
              id="category-description"
              value={form.description}
              onChange={(event) =>
                setField("description", event.target.value)
              }
              maxLength={1000}
              rows={3}
              placeholder="وصف مختصر وواضح للفئة…"
            />
          </Field>

          <Field label="حالة التفعيل" htmlFor="category-status">
            <Select
              id="category-status"
              value={form.isActive ? "active" : "inactive"}
              onChange={(event) =>
                setField("isActive", event.target.value === "active")
              }
            >
              <option value="active">مفعّلة — تظهر في المتجر</option>
              <option value="inactive">غير مفعّلة — مخفية عن المتجر</option>
            </Select>
          </Field>

          <Field
            label="ترتيب العرض"
            htmlFor="category-sort-order"
            error={fieldError("sortOrder")}
            hint="الأرقام الأصغر تظهر أولًا."
          >
            <Input
              id="category-sort-order"
              type="number"
              inputMode="numeric"
              min={0}
              max={9999}
              step={1}
              value={form.sortOrder}
              onChange={(event) => setField("sortOrder", event.target.value)}
              dir="ltr"
            />
          </Field>
        </div>
      </section>

      <CategoryImageField
        value={form.image}
        categoryName={form.name}
        onChange={(image) => setField("image", image)}
      />

      <section
        aria-labelledby="category-image-alt-heading"
        className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
      >
        <h2
          id="category-image-alt-heading"
          className="text-sm font-bold text-plum"
        >
          النص البديل للصورة
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          وصف قصير للصورة يُستخدم لقارئات الشاشة ومحركات البحث. إن تُرك فارغًا
          سيُستخدم اسم الفئة.
        </p>
        <div className="mt-3">
          <Field
            label="Alt text"
            htmlFor="category-image-alt"
            error={fieldError("imageAlt")}
          >
            <Input
              id="category-image-alt"
              value={form.imageAlt}
              onChange={(event) => setField("imageAlt", event.target.value)}
              maxLength={200}
              placeholder={form.name || "وصف صورة الفئة"}
            />
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-2 rounded-[1.5rem] border border-line bg-white/70 p-4">
        <Button asChild variant="outline">
          <Link href="/admin/categories">إلغاء</Link>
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
              ? "إنشاء الفئة"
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
