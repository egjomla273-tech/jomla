import Link from "next/link";
import { ClipboardList, SearchX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/store/empty-state";
import { ProductsPagination } from "@/components/admin/products/products-pagination";
import { OrdersToolbar } from "@/components/admin/orders/orders-toolbar";
import type {
  AdminOrderListItem,
  AdminOrderPage,
  AdminOrderStatusFilter,
} from "@/server/admin-orders";
import { orderStatusConfig } from "@/lib/checkout";
import { formatPrice } from "@/lib/utils";
import type { OrderStatus } from "@/types";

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

type OrdersTableProps = {
  orders: AdminOrderListItem[];
  page: AdminOrderPage;
  params: Record<string, string>;
  hasFilters: boolean;
  search: string;
  status: AdminOrderStatusFilter;
  from: string;
  to: string;
};

export function OrdersTable({
  orders,
  page,
  params,
  hasFilters,
  search,
  status,
  from,
  to,
}: OrdersTableProps) {
  return (
    <div className="space-y-5">
      <OrdersToolbar
        search={search}
        status={status}
        from={from}
        to={to}
      />

      {orders.length === 0 ? (
        <EmptyState
          icon={hasFilters ? SearchX : ClipboardList}
          title={
            hasFilters ? "مفيش طلبات مطابقة" : "لسه مفيش طلبات"
          }
          description={
            hasFilters
              ? "جرّبي تغيّري البحث أو الحالة أو نطاق التاريخ."
              : "هنا هتظهر الطلبات اللي العملاء بيسجلوها من صفحة إتمام الطلب."
          }
          action={
            hasFilters
              ? { label: "امسحي الفلاتر", href: "/admin/orders" }
              : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-[1.5rem] border border-line bg-white/70">
            <table className="w-full min-w-[58rem] border-collapse text-sm">
              <caption className="sr-only">
                قائمة الطلبات مع رقم الطلب واسم العميل والحالة والإجمالي
              </caption>
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th scope="col" className="px-4 py-3 text-start font-medium">
                    رقم الطلب
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    العميل
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    المحافظة
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    الأصناف
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    الإجمالي
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    الحالة
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    التاريخ
                  </th>
                  <th scope="col" className="px-4 py-3 text-end font-medium">
                    التفاصيل
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-line/60 last:border-0 hover:bg-cream/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        dir="ltr"
                        className="font-mono text-xs font-semibold text-plum transition-colors hover:text-plum/70"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block font-medium text-plum">
                        {order.customerName}
                      </span>
                      <span
                        className="mt-0.5 block text-[0.68rem] text-muted"
                        dir="ltr"
                      >
                        {order.customerPhone}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-plum/80">
                      {order.governorate}
                      <span className="mt-0.5 block text-[0.68rem] text-muted">
                        {order.city}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">
                      {order.itemCount}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold text-plum">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant={statusVariant[order.status]}>
                        {orderStatusConfig[order.status]?.label ?? order.status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[0.68rem] text-muted">
                      {dateFormatter.format(new Date(order.createdAt))}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-xs font-medium text-plum underline-offset-4 hover:underline"
                      >
                        عرض
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ProductsPagination
            page={page.page}
            totalPages={page.totalPages}
            total={page.total}
            pageSize={page.pageSize}
            params={params}
            itemLabel="طلب"
            ariaLabel="ترقيم صفحات الطلبات"
          />
        </>
      )}
    </div>
  );
}
