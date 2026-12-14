import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { trackOrder } from "@/server/orders";
import { verifySameOrigin } from "@/server/admin-http";
import { rateLimitResponse } from "@/server/security/rate-limit";

const trackSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(6).max(25),
});

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const limited = await rateLimitResponse("track-order", 20, 60);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "أدخلي رقم الطلب ورقم الموبايل اللي استخدمتيه في الطلب" },
      { status: 400 },
    );
  }

  const db = await getDb();
  const order = await trackOrder(
    db,
    parsed.data.orderNumber,
    parsed.data.phone,
  );

  if (!order) {
    return Response.json(
      { error: "معرفناش نلاقي طلب بالبيانات دي. اتأكدي من الرقم والموبايل." },
      { status: 404 },
    );
  }

  return Response.json(
    { order },
    { headers: { "Cache-Control": "no-store" } },
  );
}
