import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { quoteShipping } from "@/server/shipping";
import { toPiastres, fromPiastres } from "@/lib/utils";
import { verifySameOrigin } from "@/server/admin-http";

const quoteSchema = z.object({
  governorate: z.string().trim().min(2).max(60),
  subtotal: z.number().min(0).max(10_000_000),
});

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "محافظة مش صالحة" }, { status: 400 });
  }

  const db = await getDb();
  const quote = await quoteShipping(
    db,
    parsed.data.governorate,
    toPiastres(parsed.data.subtotal),
  );

  if (!quote) {
    return Response.json(
      { error: "الشحن مش متاح للمحافظة دي حاليًا" },
      { status: 404 },
    );
  }

  return Response.json({
    governorate: quote.governorate,
    zoneName: quote.zoneName,
    fee: fromPiastres(quote.fee),
    freeShippingApplied: quote.freeShippingApplied,
    freeShippingThreshold:
      quote.freeShippingThreshold === null
        ? null
        : fromPiastres(quote.freeShippingThreshold),
  });
}
