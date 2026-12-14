"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Power, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAdminToast } from "@/components/admin/toast";

export type CouponRow = {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  reservedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
};

type FormState = {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  minimumOrderAmount: string;
  maximumDiscount: string;
  usageLimit: string;
  startsAt: string;
  expiresAt: string;
};

const emptyForm: FormState = {
  code: "",
  discountType: "percentage",
  discountValue: "",
  minimumOrderAmount: "0",
  maximumDiscount: "",
  usageLimit: "",
  startsAt: "",
  expiresAt: "",
};

export function CouponManager({
  canEdit,
  initialCoupons,
}: {
  canEdit: boolean;
  initialCoupons: CouponRow[];
}) {
  const { notify } = useAdminToast();
  const router = useRouter();
  const coupons = initialCoupons;
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit) return;

    const payload = {
      code: form.code.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minimumOrderAmount: Number(form.minimumOrderAmount || "0"),
      maximumDiscount:
        form.maximumDiscount.trim() === ""
          ? null
          : Number(form.maximumDiscount),
      usageLimit:
        form.usageLimit.trim() === "" ? null : Number(form.usageLimit),
      startsAt: form.startsAt,
      expiresAt: form.expiresAt,
      isActive: true,
    };

    setSaving(true);
    try {
      const response = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        notify(body.error ?? "معرفناش نحفظ كود الخصم.", "error");
        return;
      }
      notify("اتحفظ كود الخصم بنجاح.");
      setForm(emptyForm);
      router.refresh();
    } catch {
      notify("معرفناش نحفظ كود الخصم.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(coupon: CouponRow) {
    setBusyId(coupon.id);
    try {
      const response = await fetch(`/api/admin/coupons/${coupon.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        notify(body.error ?? "معرفناش نحدّث الكود.", "error");
        return;
      }
      notify(coupon.isActive ? "اتعطّل الكود." : "اتفعّل الكود.");
      router.refresh();
    } catch {
      notify("معرفناش نحدّث الكود.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(coupon: CouponRow) {
    if (!window.confirm(`متأكدة إنك عايزة تحذفي الكود ${coupon.code}؟`)) return;
    setBusyId(coupon.id);
    try {
      const response = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "DELETE",
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        notify(body.error ?? "معرفناش نحذف الكود.", "error");
        return;
      }
      notify("اتحذف الكود.");
      router.refresh();
    } catch {
      notify("معرفناش نحذف الكود.", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {canEdit ? (
        <form
          onSubmit={create}
          className="rounded-[1.5rem] border border-line bg-white/70 p-4 sm:p-5"
        >
          <h2 className="text-sm font-bold text-plum">إضافة كود خصم</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-plum">
              الكود
              <Input
                className="mt-1.5"
                value={form.code}
                onChange={(event) => setField("code", event.target.value)}
                maxLength={40}
                required
                placeholder="SAVE10"
              />
            </label>
            <label className="block text-xs font-medium text-plum">
              النوع
              <Select
                className="mt-1.5 h-12"
                value={form.discountType}
                onChange={(event) =>
                  setField(
                    "discountType",
                    event.target.value as FormState["discountType"],
                  )
                }
              >
                <option value="percentage">نسبة مئوية</option>
                <option value="fixed">مبلغ ثابت (ج.م)</option>
              </Select>
            </label>
            <label className="block text-xs font-medium text-plum">
              القيمة
              <Input
                className="mt-1.5"
                type="number"
                min={0}
                step={1}
                value={form.discountValue}
                onChange={(event) =>
                  setField("discountValue", event.target.value)
                }
                required
              />
            </label>
            <label className="block text-xs font-medium text-plum">
              حد أدنى للطلب (ج.م)
              <Input
                className="mt-1.5"
                type="number"
                min={0}
                step={1}
                value={form.minimumOrderAmount}
                onChange={(event) =>
                  setField("minimumOrderAmount", event.target.value)
                }
              />
            </label>
            <label className="block text-xs font-medium text-plum">
              أقصى خصم (ج.م)
              <Input
                className="mt-1.5"
                type="number"
                min={0}
                step={1}
                value={form.maximumDiscount}
                onChange={(event) =>
                  setField("maximumDiscount", event.target.value)
                }
                placeholder="اختياري"
              />
            </label>
            <label className="block text-xs font-medium text-plum">
              حد الاستخدام
              <Input
                className="mt-1.5"
                type="number"
                min={1}
                step={1}
                value={form.usageLimit}
                onChange={(event) => setField("usageLimit", event.target.value)}
                placeholder="غير محدود"
              />
            </label>
            <label className="block text-xs font-medium text-plum">
              يبدأ في
              <Input
                className="mt-1.5"
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) => setField("startsAt", event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-plum">
              ينتهي في
              <Input
                className="mt-1.5"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) => setField("expiresAt", event.target.value)}
              />
            </label>
          </div>
          <div className="mt-4 flex items-center justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
              {saving ? "بنحفظ…" : "إضافة الكود"}
            </Button>
          </div>
        </form>
      ) : (
        <p className="rounded-2xl border border-line bg-white/60 px-4 py-3 text-xs text-muted">
          إدارة أكواد الخصم متاحة لمالك المتجر بس.
        </p>
      )}

      <div className="overflow-x-auto rounded-[1.5rem] border border-line bg-white/70">
        <table className="w-full min-w-[55rem] border-collapse text-sm">
          <caption className="sr-only">قائمة أكواد الخصم</caption>
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th className="px-4 py-3 text-start font-medium">الكود</th>
              <th className="px-3 py-3 text-start font-medium">القيمة</th>
              <th className="px-3 py-3 text-start font-medium">الاستخدام</th>
              <th className="px-3 py-3 text-start font-medium">الحد الأدنى</th>
              <th className="px-3 py-3 text-start font-medium">الحالة</th>
              <th className="px-4 py-3 text-end font-medium">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  لسه مفيش أكواد خصم.
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => (
                <tr
                  key={coupon.id}
                  className="border-b border-line/60 last:border-0 hover:bg-cream/40"
                >
                  <td className="px-4 py-3 font-medium text-plum">
                    {coupon.code}
                  </td>
                  <td className="px-3 py-3">
                    {coupon.discountType === "percentage"
                      ? `${coupon.discountValue}%`
                      : `${coupon.discountValue.toLocaleString("ar-EG")} ج.م`}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted">
                    {coupon.usedCount}
                    {coupon.reservedCount > 0
                      ? ` + ${coupon.reservedCount} محجوز`
                      : ""}
                    {coupon.usageLimit !== null
                      ? ` / ${coupon.usageLimit}`
                      : " / غير محدود"}
                  </td>
                  <td className="px-3 py-3">
                    {coupon.minimumOrderAmount.toLocaleString("ar-EG")} ج.م
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={coupon.isActive ? "sage" : "outline"}>
                      {coupon.isActive ? "مفعّل" : "معطّل"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="iconSm"
                        disabled={!canEdit || busyId === coupon.id}
                        onClick={() => toggle(coupon)}
                        title={coupon.isActive ? "تعطيل" : "تفعيل"}
                      >
                        <Power aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="iconSm"
                        disabled={!canEdit || busyId === coupon.id}
                        onClick={() => remove(coupon)}
                        title="حذف"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
