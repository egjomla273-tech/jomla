import { connection } from "next/server";
import { getDb } from "@/server/db";
import {
  ADMIN_ORDERS_PAGE_SIZE,
  listAdminOrdersPage,
  normalizeAdminOrderStatus,
} from "@/server/admin-orders";
import { requireApiAdmin, routeError } from "@/server/admin-http";

export async function GET(request: Request) {
  await connection();

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const db = await getDb();
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") ?? "1");
    const pageSize = Number(
      url.searchParams.get("pageSize") ?? ADMIN_ORDERS_PAGE_SIZE,
    );

    const result = await listAdminOrdersPage(db, {
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : undefined,
      search: url.searchParams.get("search") ?? undefined,
      status: normalizeAdminOrderStatus(url.searchParams.get("status")),
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    });

    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError(error);
  }
}
