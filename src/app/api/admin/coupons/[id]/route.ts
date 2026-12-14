import { connection } from "next/server";
import { getDb } from "@/server/db";
import { deleteCoupon, updateCoupon } from "@/server/admin-marketing";
import { couponInputSchema } from "@/server/validation";
import {
  jsonError,
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteParams) {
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
    const { id } = await params;
    const db = await getDb();
    await updateCoupon(db, id, input);
    return Response.json({ success: true });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  if (auth.admin.role !== "owner") {
    return jsonError("إدارة أكواد الخصم متاحة لمالك المتجر فقط.", 403);
  }

  try {
    const { id } = await params;
    const db = await getDb();
    await deleteCoupon(db, id);
    return Response.json({ success: true });
  } catch (error) {
    return routeError(error);
  }
}
