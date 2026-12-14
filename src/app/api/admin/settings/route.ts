import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import {
  getStorefrontSettings,
  resolveStoreWhatsAppPhone,
  saveSettings,
} from "@/server/settings";
import {
  jsonError,
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";
import { normalizeWhatsAppPhone } from "@/lib/whatsapp";

const settingsSchema = z.object({
  whatsapp: z.string().trim().max(30).optional(),
});

export async function GET() {
  await connection();

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  const db = await getDb();
  const settings = await getStorefrontSettings(db);
  const resolved = await resolveStoreWhatsAppPhone(db);

  return Response.json({
    whatsapp: settings.whatsapp,
    resolvedWhatsApp: resolved,
  });
}

export async function PUT(request: Request) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  if (auth.admin.role !== "owner") {
    return jsonError("تعديل الإعدادات متاح لمالك المتجر بس.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "بيانات مش صالحة." }, { status: 400 });
  }

  try {
    const parsed = settingsSchema.parse(body);
    const raw = parsed.whatsapp?.trim() ?? "";
    const normalized = raw ? normalizeWhatsAppPhone(raw) : null;

    if (raw && !normalized) {
      return Response.json(
        {
          error:
            "اكتبي رقم واتساب بصيغة دولية من غير + أو مسافات، مثل 201012345678.",
        },
        { status: 400 },
      );
    }

    const db = await getDb();
    await saveSettings(db, { whatsapp: normalized ?? "" });
    const resolved = await resolveStoreWhatsAppPhone(db);

    return Response.json({ success: true, whatsapp: normalized ?? "", resolvedWhatsApp: resolved });
  } catch (error) {
    return routeError(error);
  }
}
