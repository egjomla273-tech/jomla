import { connection } from "next/server";
import { getDb } from "@/server/db";
import {
  CheckoutError,
  checkoutRequestSchema,
  createOrder,
} from "@/server/orders";
import { verifySameOrigin } from "@/server/admin-http";
import { rateLimitResponse } from "@/server/security/rate-limit";

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const limited = await rateLimitResponse("checkout", 12, 60);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "بيانات الطلب مش مكتملة",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    const result = await createOrder(db, parsed.data);
    return Response.json(result, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return Response.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("checkout failed", error);
    return Response.json(
      { error: "معرفناش نأكد الطلب دلوقتي. حاولي تاني بعد شوية." },
      { status: 500 },
    );
  }
}
