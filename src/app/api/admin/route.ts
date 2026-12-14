import { connection } from "next/server";
import { getDb } from "@/server/db";
import { login, setAdminSessionCookie } from "@/server/auth/session";
import { rateLimitResponse } from "@/server/security/rate-limit";
import { verifySameOrigin } from "@/server/admin-http";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().email().min(1, "البريد الإلكتروني مطلوب"),
  password: z.string().trim().min(6, "كلمة المرور لازم تكون ٦ حروف على الأقل").max(120),
});

export async function POST(request: Request) {
  await connection();

  const originError = verifySameOrigin(request);
  if (originError) return originError;

  const limited = await rateLimitResponse("admin-login", 10, 60);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "بيانات الدخول مش صالحة" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "بيانات مش صحيحة",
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
    const result = await login(parsed.data.email, parsed.data.password, db);

    if (result.error) {
      return Response.json({ error: result.error }, { status: 401 });
    }

    const { admin } = result;
    await setAdminSessionCookie(admin);

    return Response.json({
      success: true,
      admin: {
        id: admin.id,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("admin login failed", error);
    return Response.json(
      { error: "معرفناش نسجّل الدخول دلوقتي" },
      { status: 500 },
    );
  }
}