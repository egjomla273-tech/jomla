/**
 * Initial Admin Setup
 * 
 * This module exports a function to create the first administrator.
 * It should be run once during initial deployment.
 * 
 * The admin password is hashed using PBKDF2 with 210,000 iterations.
 * The admin email and password should be provided securely (not committed to source control).
 */

import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hashPassword } from "./auth/password";
import * as schema from "./db/schema";

export async function setupInitialAdmin(email: string, password: string) {
  const { env } = await getCloudflareContext({ async: true });

  if (!env.DB) {
    throw new Error("D1 binding `DB` not configured");
  }

  const db = drizzle(env.DB, { schema });

  // Check if admin already exists
  const [existing] = await db
    .select()
    .from(schema.admins)
    .where(sql`lower(${schema.admins.email}) = lower(${email})`)
    .limit(1);

  if (existing) {
    console.log("Admin already exists. Skipping setup.");
    return existing;
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create admin
  const adminId = crypto.randomUUID();
  const [admin] = await db.insert(schema.admins).values({
    id: adminId,
    name: "Store Owner",
    email,
    passwordHash,
    role: "owner",
    isActive: true,
  }).returning();

  console.log("Initial admin created successfully");
  return admin;
}