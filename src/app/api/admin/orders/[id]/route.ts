import { connection } from "next/server";
import { getDb } from "@/server/db";
import { getAdminOrderDetail } from "@/server/admin-orders";
import { requireApiAdmin, routeError } from "@/server/admin-http";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  await connection();

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const db = await getDb();
    const order = await getAdminOrderDetail(db, id);

    if (!order) {
      return Response.json({ error: "الطلب غير موجود." }, { status: 404 });
    }

    return Response.json({ order }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError(error);
  }
}
