import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { updateProductStock } from "@/server/admin-catalog";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

const stockSchema = z.object({
  stockQuantity: z
    .number()
    .int("الكمية يجب أن تكون عددًا صحيحًا")
    .min(0, "لا يمكن أن تكون الكمية سالبة")
    .max(1_000_000, "الكمية كبيرة جدًا"),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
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
    const { stockQuantity } = stockSchema.parse(body);
    const { id } = await params;
    const db = await getDb();
    const product = await updateProductStock(db, id, stockQuantity);
    return Response.json({ success: true, product });
  } catch (error) {
    return routeError(error);
  }
}
