import { ZodError } from "zod";
import { getCurrentAdmin } from "@/server/auth/session";
import {
  AdminNotFoundError,
  AdminValidationError,
} from "@/server/admin-catalog";
import {
  ImageStorageNotConfiguredError,
  ImageValidationError,
} from "@/server/images";
import type { AdminRecord } from "@/server/db/schema";

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/**
 * Applies a same-origin check to every state-changing admin request. The admin
 * session cookie is already SameSite=Lax; this adds an Origin allow-check for
 * browsers/proxies that send cross-site form or fetch requests.
 */
export function verifySameOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) {
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") {
      return jsonError("الطلب ده مش موثوق.", 403);
    }
    return null;
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return jsonError("الطلب ده مش موثوق.", 403);
  }

  const requestHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!requestHost || originHost !== requestHost) {
    return jsonError("الطلب ده مش موثوق.", 403);
  }

  return null;
}

export type AdminAuthResult =
  | { admin: AdminRecord; response?: never }
  | { admin?: never; response: Response };

/**
 * Pure authorization outcome used by `requireApiAdmin`. Keeping the decision
 * separate makes it possible to verify the unauthorized path without a Next.js
 * request context.
 */
export function resolveApiAdmin(admin: AdminRecord | null): AdminAuthResult {
  if (!admin) {
    return { response: jsonError("غير مصرح. سجّلي الدخول الأول.", 401) };
  }

  return { admin };
}

export async function requireApiAdmin(): Promise<AdminAuthResult> {
  return resolveApiAdmin(await getCurrentAdmin());
}

export function routeError(error: unknown) {
  if (error instanceof ZodError) {
    return Response.json(
      {
        error: "بيانات مش صالحة. راجعي الحقول المظللة.",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  if (error instanceof AdminValidationError) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  if (error instanceof ImageValidationError) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  if (error instanceof AdminNotFoundError) {
    return Response.json({ error: error.message }, { status: 404 });
  }

  if (error instanceof ImageStorageNotConfiguredError) {
    return Response.json({ error: error.message }, { status: 503 });
  }

  console.error(
    "Admin API error",
    error instanceof Error ? error.message : error,
  );

  return Response.json(
    { error: "معرفناش نكمّل العملية دلوقتي. حاولي تاني." },
    { status: 500 },
  );
}
