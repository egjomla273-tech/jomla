import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import * as schema from "./schema";

export type Database = DrizzleD1Database<typeof schema>;

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    R2_IMAGES?: R2Bucket;
    R2_PUBLIC_URL?: string;
    ADMIN_SESSION_SECRET?: string;
    SITE_URL?: string;
    WHATSAPP_STORE_PHONE?: string;
  }
}

/**
 * Returns the request-scoped D1 database. The binding is provided by
 * Cloudflare in production and by Wrangler's local platform proxy in dev.
 */
export async function getDb(): Promise<Database> {
  const { env } = await getCloudflareContext({ async: true });

  if (!env.DB) {
    throw new Error(
      "D1 binding `DB` is not configured. Run `npm run db:migrate:local` and start the app with the Cloudflare dev bindings.",
    );
  }

  return drizzle(env.DB, { schema });
}

export async function getR2(): Promise<R2Bucket | null> {
  const { env } = await getCloudflareContext({ async: true });
  const images = (env as unknown as { R2_IMAGES?: R2Bucket }).R2_IMAGES;
  return images ?? null;
}

export async function getEnvValue(key: keyof CloudflareEnv): Promise<string | undefined> {
  const { env } = await getCloudflareContext({ async: true });
  const value = env[key];
  return typeof value === "string" ? value : undefined;
}

export { schema };
