import Link from "next/link";
import { MapPinned, Plus, SearchX } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/store/empty-state";
import { ShippingToolbar } from "@/components/admin/shipping/shipping-toolbar";
import { ShippingTable } from "@/components/admin/shipping/shipping-table";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { listAdminShippingZones } from "@/server/admin-marketing";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminShippingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const params = await searchParams;

  const search = (first(params.search) ?? "").trim().slice(0, 120);
  const rawStatus = first(params.status);
  const status =
    rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";

  const parsedPage = Number(first(params.page) ?? "1");
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const pageSize = 20;

  const db = await getDb();
  const result = await listAdminShippingZones(db, { search, status });

  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startIndex = (page - 1) * pageSize;
  const items = result.slice(startIndex, startIndex + pageSize);

  const hasFilters = Boolean(search) || status !== "all";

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
                مناطق الشحن
              </h1>
              <Badge variant="soft">
                {formatNumber(total)} منطقة شحن
              </Badge>
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              ظبّطي مناطق الشحن والتكاليف والمحافظات عشان تكلفة الشحن تتحسب صح
              في صفحة الدفع.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/orders">إدارة الطلبات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/products">إدارة المنتجات</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/shipping/new">
                <Plus aria-hidden="true" />
                إضافة منطقة شحن
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <ShippingToolbar search={search} status={status} />

          <div className="mt-5">
            {total === 0 ? (
              hasFilters ? (
                <EmptyState
                  icon={SearchX}
                  title="مفيش مناطق مطابقة"
                  description="جرّبي تغيّري كلمات البحث أو فلترة الحالة عشان تلاقي المنطقة اللي بتدوري عليها."
                  action={{ label: "امسحي الفلاتر", href: "/admin/shipping" }}
                  secondaryAction={{
                    label: "إضافة منطقة شحن",
                    href: "/admin/shipping/new",
                  }}
                />
              ) : (
                <EmptyState
                  icon={MapPinned}
                  title="لسه مفيش مناطق شحن"
                  description="ابدئي بإضافة أول منطقة شحن عشان تكلفة التوصيل تظهر في صفحة الدفع."
                  action={{
                    label: "إضافة منطقة شحن",
                    href: "/admin/shipping/new",
                  }}
                />
              )
            ) : (
              <ShippingTable items={items} />
            )}
          </div>

          {totalPages > 1 ? (
            <div className="mt-6 flex items-center justify-center gap-3 text-xs">
              {page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/admin/shipping?page=${page - 1}${search ? `&search=${encodeURIComponent(search)}` : ""}${status !== "all" ? `&status=${status}` : ""}`}
                  >
                    السابق
                  </Link>
                </Button>
              ) : null}
              <span className="text-muted">
                صفحة {page} من {totalPages}
              </span>
              {page < totalPages ? (
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/admin/shipping?page=${page + 1}${search ? `&search=${encodeURIComponent(search)}` : ""}${status !== "all" ? `&status=${status}` : ""}`}
                  >
                    التالي
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </Container>
    </div>
  );
}
