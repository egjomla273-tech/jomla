import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { toggleCategoryActive } from "@/server/admin-catalog";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

const statusSchema = z.object({ isActive: z.boolean() });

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
    const { isActive } = statusSchema.parse(body);
    const { id } = await params;
    const db = await getDb();
    await toggleCategoryActive(db, id, isActive);
    return Response.json({ success: true, isActive });
  } catch (error) {
    return routeError(error);
  }
}
