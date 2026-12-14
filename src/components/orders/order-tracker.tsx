"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Loader2, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice, fromPiastres } from "@/lib/utils";
import { orderStatusConfig } from "@/lib/checkout";
import type { TrackedOrder } from "@/types";

export function OrderTracker() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function track(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        order?: TrackedOrder;
        error?: string;
      };

      if (!response.ok || !body.order) {
        setOrder(null);
        setError(body.error ?? "ملقيناش طلب بالبيانات دي.");
        return;
      }

      setOrder(body.order);
    } catch {
      setError("معرفناش نبحث عن الطلب. اتأكدي من الاتصال وجرّبي تاني.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form
        onSubmit={track}
        className="rounded-[1.75rem] border border-line bg-white/70 p-5 sm:p-6"
      >
        <h2 className="text-lg font-semibold text-plum">ابحثي عن طلبك</h2>
        <p className="mt-1 text-xs text-muted">
          اكتبي رقم الطلب ورقم الهاتف اللي استخدمتيه وقت الشراء.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="track-order-number"
              className="mb-1.5 block text-[0.72rem] font-medium text-plum"
            >
              رقم الطلب
            </label>
            <Input
              id="track-order-number"
              value={orderNumber}
              onChange={(event) => setOrderNumber(event.target.value)}
              placeholder="JML-2601-XXXXXX"
              dir="ltr"
              className="text-start"
              required
              maxLength={40}
            />
          </div>

          <div>
            <label
              htmlFor="track-phone"
              className="mb-1.5 block text-[0.72rem] font-medium text-plum"
            >
              رقم الهاتف
            </label>
            <Input
              id="track-phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="01xxxxxxxxx"
              dir="ltr"
              className="text-start"
              required
              maxLength={25}
            />
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-xs font-medium text-[#a34a5f]">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="mt-4" disabled={submitting}>
          {submitting ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <PackageSearch aria-hidden="true" />
          )}
          {submitting ? "بندوّر…" : "تتبّع الطلب"}
        </Button>
      </form>

      {order ? <TrackedOrderCard order={order} /> : null}
    </div>
  );
}

function TrackedOrderCard({ order }: { order: TrackedOrder }) {
  const status = orderStatusConfig[order.status];
  const reachedStatuses = new Set(
    order.timeline.filter((step) => step.date).map((step) => step.status),
  );

  return (
    <section className="rounded-[1.75rem] border border-line bg-white/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.7rem] font-medium text-muted">رقم الطلب</p>
          <p className="mt-1 text-lg font-bold text-plum" dir="ltr">
            {order.orderNumber}
          </p>
          <p className="mt-1 text-xs text-muted">
            {new Date(order.createdAt).toLocaleString("ar-EG")}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status?.tone ?? "bg-cream text-plum"}`}
        >
          {status?.label ?? order.status}
        </span>
      </div>

      <ol className="mt-6 space-y-4">
        {order.timeline.map((step) => {
          const done = reachedStatuses.has(step.status);
          const config = orderStatusConfig[step.status];

          return (
            <li key={`${step.status}-${step.date ?? "pending"}`} className="flex gap-3">
              <span className="mt-0.5 shrink-0 text-plum">
                {done ? (
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                ) : (
                  <Circle className="size-5 text-line" aria-hidden="true" />
                )}
              </span>
              <div>
                <p className={done ? "text-sm font-semibold text-plum" : "text-sm text-muted"}>
                  {step.label || config?.label || step.status}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {step.description || config?.description}
                </p>
                {step.date ? (
                  <p className="mt-0.5 text-[0.66rem] text-muted">
                    {new Date(step.date).toLocaleString("ar-EG")}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 rounded-2xl border border-line bg-cream/40 p-4">
        <h3 className="text-sm font-bold text-plum">تفاصيل الطلب</h3>
        <ul className="mt-3 space-y-2">
          {order.lines.map((line) => (
            <li key={`${line.productId}-${line.variantLabel ?? "base"}`} className="flex items-start justify-between gap-3 text-xs">
              <span className="text-plum">
                {line.name}
                {line.variantLabel ? ` — ${line.variantLabel}` : ""}
                <span className="text-muted"> × {line.quantity}</span>
              </span>
              <span className="shrink-0 font-medium text-plum">
                {formatPrice(fromPiastres(line.lineTotal))}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted">المجموع الفرعي</dt>
            <dd className="text-plum">{formatPrice(fromPiastres(order.subtotal))}</dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between">
              <dt className="text-muted">الخصم</dt>
              <dd className="text-plum">-{formatPrice(fromPiastres(order.discount))}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">الشحن</dt>
            <dd className="text-plum">{formatPrice(fromPiastres(order.shipping))}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-sm font-bold">
            <dt>الإجمالي</dt>
            <dd>{formatPrice(fromPiastres(order.total))}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
