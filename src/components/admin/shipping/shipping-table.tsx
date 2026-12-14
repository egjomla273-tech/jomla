"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Pencil, Power, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminToast } from "@/components/admin/toast";

export type ShippingZoneTableItem = {
  id: string;
  name: string;
  governorates: string[];
  shippingFee: number;
  freeShippingThreshold: number | null;
  isActive: boolean;
  createdAt: Date | string;
};

type ShippingTableProps = {
  items: ShippingZoneTableItem[];
};

function formatPiastres(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${(value / 100).toLocaleString("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ج.م`;
}

export function ShippingTable({ items }: ShippingTableProps) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function remove(zone: ShippingZoneTableItem) {
    if (
      !window.confirm(
        "هل أنت متأكدة من حذف منطقة الشحن؟ لن تؤثر على الطلبات الموجودة.",
      )
    ) {
      return;
    }

    setBusyId(zone.id);
    try {
      const response = await fetch(
        `/api/admin/shipping?id=${encodeURIComponent(zone.id)}`,
        { method: "DELETE" },
      );
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        notify(body.error ?? "تعذّر حذف منطقة الشحن.", "error");
        return;
      }
      notify("تم حذف منطقة الشحن بنجاح.");
      router.refresh();
    } catch {
      notify("تعذّر حذف منطقة الشحن. تحققي من الاتصال.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function toggle(zone: ShippingZoneTableItem) {
    setBusyId(zone.id);
    try {
      const response = await fetch(
        `/api/admin/shipping?id=${encodeURIComponent(zone.id)}&isActive=${zone.isActive ? "false" : "true"}`,
        { method: "PATCH" },
      );
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        notify(body.error ?? "تعذّر تحديث حالة المنطقة.", "error");
        return;
      }
      notify(
        zone.isActive
          ? "تم تعطيل منطقة الشحن."
          : "تم تفعيل منطقة الشحن.",
      );
      router.refresh();
    } catch {
      notify("تعذّر تحديث حالة المنطقة. تحققي من الاتصال.", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="overflow-x-auto rounded-[1.5rem] border border-line bg-white/70">
      <table className="w-full min-w-[60rem] border-collapse text-sm">
        <caption className="sr-only">
          قائمة مناطق الشحن مع المحافظة والتكلفة وحالة التفعيل
        </caption>
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th scope="col" className="px-4 py-3 text-start font-medium">
              اسم المنطقة
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              المحافظات
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              تكلفة الشحن
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              حد الشحن المجاني
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              الحالة
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              التاريخ
            </th>
            <th scope="col" className="px-4 py-3 text-end font-medium">
              إجراءات
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((zone) => {
            const busy = busyId === zone.id;

            return (
              <tr
                key={zone.id}
                className="border-b border-line/60 last:border-0 hover:bg-cream/40"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/shipping/${zone.id}/edit`}
                    className="font-medium text-plum transition-colors hover:text-plum/70"
                  >
                    {zone.name}
                  </Link>
                </td>

                <td className="px-3 py-3">
                  <span className="flex flex-wrap gap-1">
                    {zone.governorates.length ? (
                      zone.governorates.map((governorate) => (
                        <span
                          key={governorate}
                          className="inline-flex items-center gap-1 rounded border border-pink/20 bg-pink/5 px-2 py-0.5 text-[0.62rem] text-plum/70"
                        >
                          {governorate}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </span>
                </td>

                <td className="px-3 py-3">
                  {formatPiastres(zone.shippingFee)}
                </td>

                <td className="px-3 py-3">
                  {zone.freeShippingThreshold !== null
                    ? formatPiastres(zone.freeShippingThreshold)
                    : "—"}
                </td>

                <td className="px-3 py-3">
                  <Badge variant={zone.isActive ? "sage" : "outline"}>
                    {zone.isActive ? "مفعّلة" : "غير مفعّلة"}
                  </Badge>
                </td>

                <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                  {new Date(zone.createdAt).toLocaleDateString("ar-EG")}
                </td>

                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button asChild variant="outline" size="iconSm">
                      <Link
                        href={`/admin/shipping/${zone.id}/edit`}
                        title="تعديل منطقة الشحن"
                        aria-label={`تعديل ${zone.name}`}
                      >
                        <Pencil aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="iconSm"
                      onClick={() => toggle(zone)}
                      disabled={busy}
                      title={zone.isActive ? "تعطيل المنطقة" : "تفعيل المنطقة"}
                      aria-label={
                        zone.isActive ? "تعطيل المنطقة" : "تفعيل المنطقة"
                      }
                    >
                      {busy ? (
                        <Loader2 className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Power aria-hidden="true" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="iconSm"
                      onClick={() => remove(zone)}
                      disabled={busy}
                      title="حذف منطقة الشحن"
                      aria-label={`حذف ${zone.name}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
