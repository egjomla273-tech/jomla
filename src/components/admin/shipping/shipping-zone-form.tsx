"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { governorates } from "@/data/settings";
import { useAdminToast } from "@/components/admin/toast";
import { shippingZoneInputSchema } from "@/server/validation";

export type ShippingZoneFormValues = {
  name: string;
  governorates: string[];
  shippingFee: number;
  freeShippingThreshold: number | null;
  isActive: boolean;
};

type ShippingZoneFormProps = {
  mode: "create" | "edit";
  zoneId?: string;
  initial: ShippingZoneFormValues;
};

export function ShippingZoneForm({
  mode,
  zoneId,
  initial,
}: ShippingZoneFormProps) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [form, setForm] = useState<ShippingZoneFormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function setField<K extends keyof ShippingZoneFormValues>(
    key: K,
    value: ShippingZoneFormValues[K],
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function validateLocally(): Record<string, string> {
    const nextErrors: Record<string, string> = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "اسم المنطقة مطلوب (حرفان على الأقل).";
    }
    if (form.governorates.length === 0) {
      nextErrors.governorates = "اختاري محافظة واحدة على الأقل.";
    }
    if (form.shippingFee < 0) {
      nextErrors.shippingFee = "تكلفة الشحن لا يمكن أن تكون سالبة.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});

    const localErrors = validateLocally();
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      notify("راجعي الحقول المظللة قبل الحفظ.", "error");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = {
      name: form.name.trim(),
      governorates: form.governorates,
      shippingFee: form.shippingFee,
      freeShippingThreshold: form.freeShippingThreshold,
      isActive: form.isActive,
    };

    const parsed = shippingZoneInputSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        if (!nextErrors[path]) nextErrors[path] = issue.message;
      }
      setErrors(nextErrors);
      notify("بيانات غير صالحة. راجعي الحقول المظللة.", "error");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);

    try {
      const endpoint =
        mode === "edit" && zoneId
          ? `/api/admin/shipping?id=${encodeURIComponent(zoneId)}`
          : "/api/admin/shipping";
      const response = await fetch(endpoint, {
        method: mode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };

      if (!response.ok) {
        if (body.issues?.length) {
          const nextErrors: Record<string, string> = {};
          for (const issue of body.issues) {
            if (!nextErrors[issue.path]) nextErrors[issue.path] = issue.message;
          }
          setErrors(nextErrors);
        }
        notify(
          body.error ??
            (mode === "edit"
              ? "تعذّر تحديث منطقة الشحن."
              : "تعذّر إضافة منطقة الشحن."),
          "error",
        );
        return;
      }

      notify(
        mode === "edit"
          ? "تم تحديث منطقة الشحن بنجاح."
          : "تمت إضافة منطقة الشحن بنجاح.",
        "success",
      );
      router.push("/admin/shipping");
      router.refresh();
    } catch {
      notify("تعذّر حفظ منطقة الشحن. تحققي من الاتصال.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (path: string) => errors[path] || "";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/admin/shipping"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-plum"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            العودة إلى مناطق الشحن
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-plum sm:text-3xl">
            {mode === "edit"
              ? "تعديل منطقة الشحن"
              : "إضافة منطقة شحن جديدة"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            اضبطي المحافظة والتكلفة وحد الشحن المجاني لحساب التكاليف في صفحة
            الدفع.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/shipping">إدارة مناطق الشحن</Link>
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {submitting
              ? "جارٍ الحفظ…"
              : mode === "edit"
                ? "حفظ التعديلات"
                : "إنشاء منطقة الشحن"}
          </Button>
        </div>
      </div>

      <section
        aria-labelledby="shipping-basic-heading"
        className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
      >
        <h2
          id="shipping-basic-heading"
          className="text-sm font-bold text-plum"
        >
          البيانات الأساسية
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            label="اسم المنطقة"
            htmlFor="shipping-name"
            error={fieldError("name")}
          >
            <Input
              id="shipping-name"
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
              maxLength={120}
              required
              placeholder="مثال: المنطقة الرئيسية"
            />
          </Field>

          <Field
            label="المحافظات"
            htmlFor="shipping-governorates"
            error={fieldError("governorates")}
          >
            <Select
              id="shipping-governorates"
              multiple
              value={form.governorates}
              onChange={(event) => {
                const selected = Array.from(event.target.options)
                  .filter((option) => option.selected)
                  .map((option) => option.value);
                setField("governorates", selected);
              }}
              className="h-28"
            >
              {governorates.map((governorate) => (
                <option key={governorate} value={governorate}>
                  {governorate}
                </option>
              ))}
            </Select>
            <p className="mt-1 text-xs text-muted">
              اختاري المحافظات التي تغطيها هذه المنطقة.
            </p>
          </Field>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            label="تكلفة الشحن"
            htmlFor="shipping-fee"
            error={fieldError("shippingFee")}
          >
            <Input
              id="shipping-fee"
              type="number"
              inputMode="numeric"
              min={0}
              max={10_000_000}
              step={1}
              value={form.shippingFee}
              onChange={(event) =>
                setField("shippingFee", Number(event.target.value) || 0)
              }
              dir="ltr"
              placeholder="٠"
            />
            <p className="mt-1 text-xs text-muted">
              تكلفة الشحن بالجنيه المصري.
            </p>
          </Field>

          <Field
            label="حد الشحن المجاني"
            htmlFor="shipping-free-threshold"
            error={fieldError("freeShippingThreshold")}
          >
            <Input
              id="shipping-free-threshold"
              type="number"
              inputMode="numeric"
              min={0}
              max={10_000_000}
              step={1}
              value={
                form.freeShippingThreshold !== null
                  ? form.freeShippingThreshold
                  : ""
              }
              onChange={(event) => {
                const value = Number(event.target.value);
                setField(
                  "freeShippingThreshold",
                  event.target.value === "" || value <= 0 ? null : value,
                );
              }}
              dir="ltr"
              placeholder="اختياري"
            />
            <p className="mt-1 text-xs text-muted">
              المبلغ الأدنى بالجنيه المصري للحصول على شحن مجاني.
            </p>
          </Field>
        </div>
      </section>

      <section
        aria-labelledby="shipping-status-heading"
        className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
      >
        <h2
          id="shipping-status-heading"
          className="text-sm font-bold text-plum"
        >
          حالة التفعيل
        </h2>

        <div className="mt-4">
          <Select
            aria-label="حالة التفعيل"
            value={form.isActive ? "active" : "inactive"}
            onChange={(event) =>
              setField("isActive", event.target.value === "active")
            }
            className="h-11"
          >
            <option value="active">مفعّلة — تظهر في الدفع</option>
            <option value="inactive">غير مفعّلة — مخفية عن الدفع</option>
          </Select>
          <p className="mt-1 text-xs text-muted">
            الغير مفعّلة لا تظهر للعملاء في صفحة الدفع.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-2 rounded-[1.5rem] border border-line bg-white/70 p-4">
        <Button asChild variant="outline">
          <Link href="/admin/shipping">إلغاء</Link>
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Save aria-hidden="true" />
          )}
          {submitting
            ? "جارٍ الحفظ…"
            : mode === "edit"
              ? "حفظ التعديلات"
              : "إنشاء منطقة الشحن"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[0.72rem] font-medium text-plum"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          role="alert"
          className="mt-1.5 text-[0.66rem] font-medium text-[#a34a5f]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
