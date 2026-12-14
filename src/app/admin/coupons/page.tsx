import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import {
  CouponManager,
  type CouponRow,
} from "@/components/admin/coupons/coupon-manager";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { listAdminCoupons } from "@/server/admin-marketing";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const admin = await requireAdmin();
  const db = await getDb();
  const rows = await listAdminCoupons(db);

  const coupons: CouponRow[] = rows.map((row) => ({
    id: row.id,
    code: row.code,
    discountType: row.discountType,
    discountValue:
      row.discountType === "fixed" ? row.discountValue / 100 : row.discountValue,
    minimumOrderAmount: row.minimumOrderAmount / 100,
    maximumDiscount:
      row.maximumDiscount === null ? null : row.maximumDiscount / 100,
    usageLimit: row.usageLimit,
    usedCount: row.usedCount,
    reservedCount: row.reservedCount,
    startsAt: row.startsAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-medium text-muted">
              لوحة الإدارة · {admin.name}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold text-plum sm:text-3xl">
              أكواد الخصم
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              اعملي أكواد خصم بنسبة أو مبلغ ثابت، وحدّدي الحد الأدنى وعدد
              الاستخدامات وتواريخ الصلاحية.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/orders">إدارة الطلبات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/products">إدارة المنتجات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/shipping">مناطق الشحن</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/inbox">الرسائل</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <CouponManager canEdit={admin.role === "owner"} initialCoupons={coupons} />
        </div>
      </Container>
    </div>
  );
}
