import { connection } from "next/server";
import { getProductImageObject, isSafeStorageKey } from "@/server/images";

type RouteParams = { params: Promise<{ key: string[] }> };

export async function GET(request: Request, { params }: RouteParams) {
  await connection();

  const { key: segments } = await params;
  const key = (segments ?? []).join("/");

  if (!isSafeStorageKey(key)) {
    return new Response("Not found", { status: 404 });
  }

  const object = await getProductImageObject(key);

  if (!object) {
    return new Response("Not found", { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(
    headers as unknown as Parameters<typeof object.writeHttpMetadata>[0],
  );
  headers.set("etag", object.httpEtag);
  headers.set("content-length", String(object.size));
  headers.set(
    "cache-control",
    object.httpMetadata?.cacheControl ??
      "public, max-age=31536000, immutable",
  );

  if (request.headers.get("if-none-match") === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(object.body as unknown as BodyInit, { headers });
}
