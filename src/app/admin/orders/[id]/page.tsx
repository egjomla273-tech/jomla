import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MessageCircle, PackageOpen } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OrderActions } from "@/components/admin/orders/order-actions";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { getAdminOrderDetail } from "@/server/admin-orders";
import { orderStatusConfig } from "@/lib/checkout";
import { formatPrice } from "@/lib/utils";
import type { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
  timeStyle: "short",
});

const statusVariant: Record<
  OrderStatus,
  "default" | "soft" | "pink" | "butter" | "sage" | "outline"
> = {
  pending_whatsapp: "butter",
  pending: "butter",
  confirmed: "sage",
  processing: "pink",
  shipped: "pink",
  delivered: "default",
  cancelled: "outline",
};

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminOrderDetailPage({
  params,
}: OrderDetailPageProps) {
  await requireAdmin();
  const { id } = await params;
  const db = await getDb();
  const order = await getAdminOrderDetail(db, id);

  if (!order) notFound();

  const statusConfig = orderStatusConfig[order.status];

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-plum"
            >
              <ArrowRight className="size-3.5" aria-hidden="true" />
              العودة للطلبات
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1
                className="font-mono text-2xl font-bold text-plum"
                dir="ltr"
              >
                {order.orderNumber}
              </h1>
              <Badge variant={statusVariant[order.status]}>
                {statusConfig?.label ?? order.status}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-muted">
              {dateFormatter.format(new Date(order.createdAt))}
            </p>
            {statusConfig ? (
              <p className="mt-1 text-xs text-muted">
                {statusConfig.description}
              </p>
            ) : null}
          </div>

          <Button asChild variant="outline">
            <Link href="/admin/settings">
              <MessageCircle aria-hidden="true" />
              إعدادات واتساب
            </Link>
          </Button>
        </div>

        {order.status === "pending_whatsapp" ? (
          <div className="mt-6 rounded-2xl border border-butter bg-butter/30 px-4 py-3 text-sm leading-relaxed text-plum">
            الطلب ده مسجّل ومستني العميل يبعته على واتساب. فتح واتساب أو تجهيز
            الرسالة مش معناه إن العميل بعتها. أكّدي الطلب بس بعد ما الرسالة توصل
            فعلًا.
          </div>
        ) : null}

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <div className="space-y-5">
            <section className="rounded-[1.5rem] border border-line bg-white/70 p-5">
              <h2 className="text-base font-semibold text-plum">بيانات العميل</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted">الاسم</dt>
                  <dd className="mt-0.5 font-medium text-plum">
                    {order.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">الهاتف</dt>
                  <dd className="mt-0.5 text-plum" dir="ltr">
                    {order.customerPhone}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">المحافظة</dt>
                  <dd className="mt-0.5 text-plum">{order.governorate}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">المدينة والمنطقة</dt>
                  <dd className="mt-0.5 text-plum">
                    {order.city}
                    {order.area ? ` — ${order.area}` : ""}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">العنوان</dt>
                  <dd className="mt-0.5 leading-relaxed text-plum">
                    {order.address}
                  </dd>
                </div>
                {order.notes ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted">ملاحظات العميل</dt>
                    <dd className="mt-0.5 leading-relaxed text-plum">
                      {order.notes}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section className="rounded-[1.5rem] border border-line bg-white/70 p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-plum">
                <PackageOpen className="size-4" aria-hidden="true" />
                المنتجات (نسخة محفوظة وقت الطلب)
              </h2>
              <div className="mt-4 divide-y divide-line">
                {order.lines.map((line) => (
                  <div
                    key={line.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-plum">{line.productName}</p>
                      {line.variantName ? (
                        <p className="text-xs text-muted">{line.variantName}</p>
                      ) : null}
                      <p className="mt-0.5 text-xs text-muted">
                        {line.sku ? `SKU: ${line.sku} · ` : ""}
                        الكمية: {line.quantity} × {formatPrice(line.unitPrice)}
                      </p>
                    </div>
                    <p className="font-semibold text-plum">
                      {formatPrice(line.total)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-line bg-white/70 p-5">
              <h2 className="text-base font-semibold text-plum">سجل الحالة</h2>
              <ol className="mt-4 space-y-3">
                {order.history.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-2xl border border-line/70 bg-cream/40 px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-plum">
                        {orderStatusConfig[entry.status as OrderStatus]?.label ??
                          entry.status}
                      </span>
                      <span className="text-[0.68rem] text-muted">
                        {dateFormatter.format(new Date(entry.createdAt))}
                      </span>
                    </div>
                    {entry.note ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {entry.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <section className="rounded-[1.5rem] border border-line bg-white/80 p-5">
              <h2 className="text-base font-semibold text-plum">الإجراءات</h2>
              <div className="mt-4">
                <OrderActions order={order} />
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-line bg-white/80 p-5">
              <h2 className="text-base font-semibold text-plum">الملخص المالي</h2>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>المجموع الفرعي</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                {order.discount > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>
                      الخصم
                      {order.couponCode ? ` (${order.couponCode})` : ""}
                    </span>
                    <span>-{formatPrice(order.discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted">
                  <span>الشحن</span>
                  <span>
                    {order.shippingFee === 0
                      ? "مجاني"
                      : formatPrice(order.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-plum">
                  <span>الإجمالي</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
                <p className="pt-2 text-xs text-muted">
                  الدفع عند الاستلام · {order.paymentStatus}
                </p>
              </div>
            </section>
          </aside>
        </div>
      </Container>
    </div>
  );
}
