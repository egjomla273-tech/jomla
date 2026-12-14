import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OrdersTable } from "@/components/admin/orders/orders-table";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import {
  ADMIN_ORDERS_PAGE_SIZE,
  listAdminOrdersPage,
  normalizeAdminOrderStatus,
} from "@/server/admin-orders";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type OrdersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function validDate(value: string | undefined) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

export default async function AdminOrdersPage({ searchParams }: OrdersPageProps) {
  const admin = await requireAdmin();
  const params = await searchParams;

  const search = (first(params.search) ?? "").trim().slice(0, 120);
  const status = normalizeAdminOrderStatus(first(params.status));
  const from = validDate(first(params.from));
  const to = validDate(first(params.to));
  const parsedPage = Number(first(params.page) ?? "1");
  const page = Number.isFinite(parsedPage) ? parsedPage : 1;

  const db = await getDb();
  const result = await listAdminOrdersPage(db, {
    page,
    pageSize: ADMIN_ORDERS_PAGE_SIZE,
    search,
    status,
    from: from || undefined,
    to: to || undefined,
  });

  const hasFilters =
    Boolean(search) || status !== "all" || Boolean(from) || Boolean(to);
  const tableParams: Record<string, string> = {};
  if (search) tableParams.search = search;
  if (status !== "all") tableParams.status = status;
  if (from) tableParams.from = from;
  if (to) tableParams.to = to;

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-medium text-muted">
              لوحة الإدارة · {admin.name}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-plum sm:text-3xl">
                الطلبات
              </h1>
              <Badge variant="soft">
                {formatNumber(result.total)} طلب
              </Badge>
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              راجعي طلبات واتساب، أكّديها بإيدك عشان المخزون يتخصم، أو ارفضيها
              بسبب واضح. الطلبات القديمة لسه تقدري تراجعيها.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/products">إدارة المنتجات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/coupons">أكواد الخصم</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/inbox">الرسائل</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/settings">إعدادات واتساب</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">العودة للمتجر</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <OrdersTable
            orders={result.items}
            page={result}
            params={tableParams}
            hasFilters={hasFilters}
            search={search}
            status={status}
            from={from}
            to={to}
          />
        </div>

        {result.total > 0 ? (
          <p className="mt-6 flex items-center justify-center gap-1.5 text-[0.68rem] text-muted">
            <ClipboardList className="size-3.5" aria-hidden="true" />
            تأكيد الطلب بيخصم المخزون مرة واحدة بس، ولو المخزون مش كافي مش
            هيتقبل التأكيد.
          </p>
        ) : null}
      </Container>
    </div>
  );
}
