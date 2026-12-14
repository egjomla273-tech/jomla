import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import {
  rejectAdminOrder,
  updateAdminOrderStatus,
} from "@/server/admin-orders";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";
import type { OrderStatus } from "@/types";

const statusSchema = z.object({
  status: z.enum([
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  note: z.string().trim().max(500).optional(),
  reason: z.string().trim().max(500).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "بيانات غير صالحة." }, { status: 400 });
  }

  try {
    const parsed = statusSchema.parse(body);
    const { id } = await params;
    const db = await getDb();

    const order =
      parsed.status === "cancelled"
        ? await rejectAdminOrder(db, id, parsed.reason ?? parsed.note ?? "")
        : await updateAdminOrderStatus(
            db,
            id,
            parsed.status as OrderStatus,
            parsed.note,
          );

    return Response.json({ success: true, order }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError(error);
  }
}
