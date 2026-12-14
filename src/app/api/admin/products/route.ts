import { connection } from "next/server";
import { getDb } from "@/server/db";
import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  createProduct,
  listAdminProductsPage,
  normalizeProductSort,
  normalizeProductStatus,
} from "@/server/admin-catalog";
import { productInputSchema } from "@/server/validation";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";

export async function GET(request: Request) {
  await connection();

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  try {
    const db = await getDb();
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") ?? "1");
    const pageSize = Number(
      url.searchParams.get("pageSize") ?? ADMIN_PRODUCTS_PAGE_SIZE,
    );

    const result = await listAdminProductsPage(db, {
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : undefined,
      search: url.searchParams.get("search") ?? undefined,
      categoryId: url.searchParams.get("categoryId") ?? undefined,
      status: normalizeProductStatus(url.searchParams.get("status")),
      sort: normalizeProductSort(url.searchParams.get("sort")),
    });

    return Response.json(result);
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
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
    const input = productInputSchema.parse(body);
    const db = await getDb();
    const id = await createProduct(db, input);
    return Response.json({ success: true, id }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
