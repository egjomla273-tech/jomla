import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { validateCouponCode } from "@/server/orders";
import { fromPiastres, toPiastres } from "@/lib/utils";
import { verifySameOrigin } from "@/server/admin-http";
import { rateLimitResponse } from "@/server/security/rate-limit";

const schema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.number().min(0).max(10_000_000),
});

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const limited = await rateLimitResponse("coupon-validate", 20, 60);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "بيانات مش صالحة" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const result = await validateCouponCode(
      db,
      parsed.data.code,
      toPiastres(parsed.data.subtotal),
    );

    if (!result) {
      return Response.json({ error: "كود الخصم مش صحيح" }, { status: 404 });
    }

    return Response.json({
      code: result.coupon.code,
      discount: fromPiastres(result.discount),
      discountType: result.coupon.discountType,
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "معرفناش نتحقق من الكود",
      },
      { status: 400 },
    );
  }
}
