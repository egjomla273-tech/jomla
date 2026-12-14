import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { rateLimits } from "@/server/db/schema";

export async function getClientIp() {
  const list = await headers();
  const forwarded = list.get("cf-connecting-ip") ?? list.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

/**
 * Fixed-window rate limiter backed by D1. D1 serializes writes, which makes
 * this safe across Worker isolates.
 */
export async function rateLimit(
  bucket: string,
  limit: number,
  windowSeconds: number,
) {
  const db = await getDb();
  const now = Math.floor(Date.now() / 1000);
  const resetAt = now + windowSeconds;
  const key = `${bucket}:${await getClientIp()}`;

  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN ${resetAt} ELSE ${rateLimits.resetAt} END`,
      },
    })
    .returning();

  const count = row?.count ?? 1;
  const reset = row?.resetAt ?? resetAt;

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfter: Math.max(1, reset - now),
  };
}

export async function rateLimitResponse(bucket: string, limit: number, windowSeconds: number) {
  const result = await rateLimit(bucket, limit, windowSeconds);
  if (result.allowed) return null;

  return Response.json(
    { error: "عديتي الحد المسموح من المحاولات. حاولي بعد شوية." },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfter) },
    },
  );
}
