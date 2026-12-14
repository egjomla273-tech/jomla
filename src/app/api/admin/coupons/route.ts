import { connection } from "next/server";
import { getDb } from "@/server/db";
import {
  createCoupon,
  listAdminCoupons,
} from "@/server/admin-marketing";
import { couponInputSchema } from "@/server/validation";
import {
  jsonError,
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

export async function GET() {
  await connection();

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const db = await getDb();
    const rows = await listAdminCoupons(db);

    return Response.json(
      rows.map((row) => ({
        id: row.id,
        code: row.code,
        discountType: row.discountType,
        discountValue:
          row.discountType === "fixed"
            ? row.discountValue / 100
            : row.discountValue,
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
      })),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  if (auth.admin.role !== "owner") {
    return jsonError("إدارة أكواد الخصم متاحة لمالك المتجر فقط.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "بيانات غير صالحة." }, { status: 400 });
  }

  try {
    const input = couponInputSchema.parse(body);
    const db = await getDb();
    await createCoupon(db, input);
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
