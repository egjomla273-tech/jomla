import { connection } from "next/server";
import { getDb } from "@/server/db";
import { duplicateProduct } from "@/server/admin-catalog";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const db = await getDb();
    const newId = await duplicateProduct(db, id);
    return Response.json({ success: true, id: newId }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
