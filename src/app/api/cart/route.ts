import { connection } from "next/server";
import { CART_MAX_LINES } from "@/lib/cart";
import { getDb } from "@/server/db";
import { resolveCartLines } from "@/server/cart";

const MAX_REQUEST_LINES = CART_MAX_LINES * 5;

export async function POST(request: Request) {
  await connection();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  const lines = (body as { lines?: unknown }).lines;
  if (!Array.isArray(lines)) {
    return Response.json({ error: "سلة مش صالحة" }, { status: 400 });
  }

  if (lines.length > MAX_REQUEST_LINES) {
    return Response.json({ error: "عدد عناصر السلة كبير أوي" }, { status: 413 });
  }

  try {
    const db = await getDb();
    const resolution = await resolveCartLines(db, lines);

    return Response.json(resolution, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("cart resolution failed", error);
    return Response.json(
      { error: "معرفناش نحدّث السلة دلوقتي. حاولي تاني بعد شوية." },
      { status: 500 },
    );
  }
}
