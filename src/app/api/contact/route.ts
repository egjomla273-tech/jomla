import { connection } from "next/server";
import { getDb } from "@/server/db";
import { saveSettings, resolveStoreWhatsAppPhone } from "@/server/settings";
import { contactSchema } from "@/lib/contact";
import { verifySameOrigin } from "@/server/admin-http";
import { rateLimitResponse } from "@/server/security/rate-limit";

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const limited = await rateLimitResponse("contact", 5, 60);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "طلب مش صالح" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "بيانات الرسالة مش مكتملة",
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
    const uniqueKey = `contact_message_${Date.now()}_${crypto
      .randomUUID()
      .slice(0, 8)}`;

    await saveSettings(db, {
      [uniqueKey]: JSON.stringify({
        ...parsed.data,
        submittedAt: new Date().toISOString(),
      }),
    });

    const whatsapp = await resolveStoreWhatsAppPhone(db);

    return Response.json({ success: true, whatsapp }, { status: 201 });
  } catch (error) {
    console.error("contact message failed", error);
    return Response.json(
      { error: "معرفناش نبعت الرسالة دلوقتي. حاولي تاني." },
      { status: 500 },
    );
  }
}
