import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { getDb, type Database } from "@/server/db";
import { admins, type AdminRecord } from "@/server/db/schema";
import { getEnvValue } from "@/server/db";
import { verifyPassword } from "./password";

export const ADMIN_SESSION_COOKIE = "jomla_admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

type SessionPayload = {
  sub: string;
  role: "owner" | "manager";
  exp: number;
};

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "=",
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function getSessionSecret() {
  const secret =
    (await getEnvValue("ADMIN_SESSION_SECRET")) ??
    process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 24) {
    throw new Error(
      "ADMIN_SESSION_SECRET is missing or too short. Configure it with `wrangler secret put ADMIN_SESSION_SECRET` or in .dev.vars.",
    );
  }

  return secret;
}

async function getSigningKey() {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(await getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(value: string) {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await getSigningKey(),
    new TextEncoder().encode(value),
  );
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function createSessionToken(
  admin: Pick<AdminRecord, "id" | "role">,
) {
  const payload: SessionPayload = {
    sub: admin.id,
    role: admin.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };

  const encoded = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(payload)),
  );

  return `${encoded}.${await sign(encoded)}`;
}

export async function verifySessionToken(token: string) {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await getSigningKey(),
      base64UrlToBytes(signature),
      new TextEncoder().encode(encoded),
    );

    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(encoded)),
    ) as SessionPayload;

    if (
      !payload?.sub ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(admin: AdminRecord) {
  const token = await createSessionToken(admin);
  const store = await cookies();

  store.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie() {
  const store = await cookies();
  store.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function login(
  email: string,
  password: string,
  db: Database
): Promise<{ admin: AdminRecord; error?: string }> {
  const [admin] = await db
    .select()
    .from(admins)
    .where(sql`lower(${admins.email}) = lower(${email})`)
    .limit(1);

  if (!admin) {
    return { admin: {} as AdminRecord, error: "بيانات الدخول مش صحيحة" };
  }

  const valid = await verifyPassword(password, admin.passwordHash);

  if (!valid) {
    return { admin: {} as AdminRecord, error: "بيانات الدخول مش صحيحة" };
  }

  if (!admin.isActive) {
    return { admin: {} as AdminRecord, error: "حساب الإدارة معطّل" };
  }

  // The caller sets the cookie with `setAdminSessionCookie` so this function
  // stays usable in tests and non-request contexts.
  return { admin, error: undefined };
}

export async function getCurrentAdmin(): Promise<AdminRecord | null> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const db = await getDb();
  const [admin] = await db
    .select()
    .from(admins)
    .where(and(eq(admins.id, payload.sub), eq(admins.isActive, true)))
    .limit(1);

  return admin ?? null;
}

export async function requireAdmin(role?: "owner") {
  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/admin/login");
  }

  if (role === "owner" && admin.role !== "owner") {
    redirect("/admin?error=forbidden");
  }

  return admin;
}

export function hasPermission(
  admin: Pick<AdminRecord, "role">,
  permission: "settings" | "admins" | "catalog" | "orders",
) {
  if (admin.role === "owner") return true;
  return permission !== "settings" && permission !== "admins";
}
