"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAdminToast } from "@/components/admin/toast";
import type { AdminOrderDetail } from "@/server/admin-orders";
import type { OrderStatus } from "@/types";

const nextStatusOptions: Partial<
  Record<OrderStatus, Array<{ value: OrderStatus; label: string }>>
> = {
  confirmed: [{ value: "processing", label: "بدء التجهيز" }],
  processing: [{ value: "shipped", label: "تم الشحن" }],
  shipped: [{ value: "delivered", label: "تم التسليم" }],
};

async function readError(response: Response) {
  const data = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return data?.error ?? "معرفناش نكمّل العملية.";
}

export function OrderActions({ order }: { order: AdminOrderDetail }) {
  const router = useRouter();
  const { notify } = useAdminToast();
  const [busy, setBusy] = useState<"confirm" | "reject" | "status" | null>(
    null,
  );
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [nextStatus, setNextStatus] = useState<OrderStatus | "">(
    nextStatusOptions[order.status]?.[0]?.value ?? "",
  );

  const canConfirm =
    order.status === "pending_whatsapp" || order.status === "pending";
  const statusOptions = nextStatusOptions[order.status] ?? [];

  async function confirm() {
    setBusy("confirm");
    try {
      const response = await fetch(`/api/admin/orders/${order.id}/confirm`, {
        method: "POST",
      });

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      notify("اتأكد الطلب واتخصم المخزون.", "success");
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function reject() {
    if (reason.trim().length < 3) {
      notify("اكتبي سبب رفض الطلب.", "error");
      return;
    }

    setBusy("reject");
    try {
      const response = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled", reason: reason.trim() }),
      });

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      setRejectOpen(false);
      setReason("");
      notify("اترفض الطلب. المخزون ماتغيّرش.", "success");
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setBusy(null);
    }
  }

  async function advance() {
    if (!nextStatus) return;
    setBusy("status");
    try {
      const response = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!response.ok) {
        notify(await readError(response), "error");
        return;
      }

      notify("اتحدّثت حالة الطلب.", "success");
      router.refresh();
    } catch {
      notify("معرفناش نوصل للسيرفر.", "error");
    } finally {
      setBusy(null);
    }
  }

  if (!canConfirm && statusOptions.length === 0) {
    return (
      <p className="rounded-2xl border border-line bg-cream/50 px-4 py-3 text-xs text-muted">
        مفيش إجراءات متاحة للطلب ده في حالته الحالية.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {canConfirm ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={confirm} disabled={busy !== null}>
            {busy === "confirm" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
            تأكيد الطلب وخصم المخزون
          </Button>

          <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                disabled={busy !== null}
                className="text-[#a2434f]"
              >
                <XCircle aria-hidden="true" />
                رفض الطلب
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogTitle className="text-lg font-bold text-plum">
                رفض الطلب {order.orderNumber}
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm leading-relaxed text-muted">
                المخزون مش هيتعدّل لأن الطلب ده لسه ماتخصمش منه. اكتبي سبب واضح
                عشان يظهر في سجل الطلب.
              </DialogDescription>

              <label className="mt-4 block">
                <span className="mb-1.5 block text-xs font-medium text-plum">
                  سبب الرفض
                </span>
                <Textarea
                  rows={3}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="مثال: العميل لم يؤكد الطلب عبر واتساب"
                />
              </label>

              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRejectOpen(false)}
                  disabled={busy === "reject"}
                >
                  إلغاء
                </Button>
                <Button
                  type="button"
                  onClick={reject}
                  disabled={busy === "reject"}
                  className="bg-[#a2434f] text-white hover:bg-[#8d3843]"
                >
                  {busy === "reject" ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <XCircle aria-hidden="true" />
                  )}
                  تأكيد الرفض
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      ) : null}

      {statusOptions.length > 0 ? (
        <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-cream/40 p-3">
          <label className="block min-w-40 flex-1">
            <span className="mb-1.5 block text-xs font-medium text-plum">
              تحديث الحالة
            </span>
            <Select
              value={nextStatus}
              onChange={(event) =>
                setNextStatus(event.target.value as OrderStatus)
              }
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={advance}
            disabled={busy !== null || !nextStatus}
          >
            {busy === "status" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : null}
            حفظ الحالة
          </Button>
        </div>
      ) : null}
    </div>
  );
}
