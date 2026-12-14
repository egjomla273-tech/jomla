import { connection } from "next/server";
import { getDb } from "@/server/db";
import {
  deleteCategory,
  getAdminCategoryDetail,
  updateCategory,
} from "@/server/admin-catalog";
import { cleanupUnusedStorageKeys } from "@/server/images";
import { categoryInputSchema } from "@/server/validation";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  await connection();

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const db = await getDb();
    const category = await getAdminCategoryDetail(db, id);
    if (!category) {
      return Response.json({ error: "الفئة غير موجودة." }, { status: 404 });
    }
    return Response.json({ category });
  } catch (error) {
    return routeError(error);
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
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
    const { id } = await params;
    const input = categoryInputSchema.parse(body);
    const db = await getDb();
    const { removedImageStorageKeys } = await updateCategory(db, id, input);

    await cleanupUnusedStorageKeys(db, removedImageStorageKeys);

    return Response.json({ success: true, id });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const db = await getDb();
    const { storageKeys } = await deleteCategory(db, id);

    await cleanupUnusedStorageKeys(db, storageKeys);

    return Response.json({ success: true });
  } catch (error) {
    return routeError(error);
  }
}
