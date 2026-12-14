import { connection } from "next/server";
import { getCurrentAdmin } from "@/server/auth/session";

export async function GET() {
  await connection();

  try {
    const admin = await getCurrentAdmin();

    if (!admin) {
      return Response.json({ success: false }, { status: 401 });
    }

    return Response.json({
      success: true,
      admin: {
        id: admin.id,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Failed to get current admin", error);
    return Response.json(
      { success: false, error: "تعذّر التحقق من الهوية" },
      { status: 500 },
    );
  }
}