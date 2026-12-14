import { eq, sql } from "drizzle-orm";
import { getEnvValue, getR2, type Database } from "@/server/db";
import { categories, productImages } from "@/server/db/schema";

export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;

const allowedImageTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export class ImageValidationError extends Error {}

export class ImageStorageNotConfiguredError extends Error {}

export function isSafeStorageKey(key: string) {
  return (
    /^products\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(key) &&
    !key.includes("..")
  );
}

function encodeKey(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

/**
 * Returns the public URL for an object. When `R2_PUBLIC_URL` is configured the
 * object is served from the bucket's public domain; otherwise the app serves it
 * through the authenticated-free `/api/images` read route.
 */
export async function resolveImageUrl(key: string) {
  const base = await getEnvValue("R2_PUBLIC_URL");
  if (base) {
    return `${base.replace(/\/+$/, "")}/${encodeKey(key)}`;
  }
  return `/api/images/${encodeKey(key)}`;
}

export async function uploadProductImage(file: File) {
  const contentType = (file.type || "").toLowerCase();
  const extension = allowedImageTypes[contentType];

  if (!extension) {
    throw new ImageValidationError(
      "نوع الصورة غير مدعوم. المسموح: JPG أو PNG أو WebP أو AVIF أو GIF.",
    );
  }

  if (file.size <= 0) {
    throw new ImageValidationError("الملف فارغ. اختاري صورة صالحة.");
  }

  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ImageValidationError("حجم الصورة أكبر من ٥ ميجابايت.");
  }

  const bucket = await getR2();

  if (!bucket) {
    throw new ImageStorageNotConfiguredError(
      "تخزين الصور (R2) مش متظبط. ضيفي ربط R2 باسم R2_IMAGES وبعدين حاولي تاني.",
    );
  }

  const key = `products/${crypto.randomUUID()}.${extension}`;
  const bytes = await file.arrayBuffer();

  await bucket.put(key, bytes, {
    httpMetadata: {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  return {
    key,
    url: await resolveImageUrl(key),
    contentType,
    size: file.size,
  };
}

export async function getProductImageObject(key: string) {
  if (!isSafeStorageKey(key)) return null;

  const bucket = await getR2();
  if (!bucket) return null;

  const object = await bucket.get(key);
  if (!object) return null;

  return object;
}

/**
 * Deletes R2 objects that are no longer referenced by any `product_images`
 * row or category image. Objects shared by a duplicated product or reused by
 * another category are intentionally kept.
 */
export async function cleanupUnusedStorageKeys(
  db: Database,
  keys: Array<string | null | undefined>,
) {
  const uniqueKeys = [
    ...new Set(
      keys.filter(
        (key): key is string => typeof key === "string" && isSafeStorageKey(key),
      ),
    ),
  ];

  if (!uniqueKeys.length) return;

  const bucket = await getR2();
  if (!bucket) return;

  for (const key of uniqueKeys) {
    const [row] = await db
      .select({ count: sql<number>`count(*)` })
      .from(productImages)
      .where(eq(productImages.storageKey, key));

    if (Number(row?.count ?? 0) > 0) continue;

    const [categoryRow] = await db
      .select({ count: sql<number>`count(*)` })
      .from(categories)
      .where(eq(categories.imageStorageKey, key));

    if (Number(categoryRow?.count ?? 0) > 0) continue;

    try {
      await bucket.delete(key);
    } catch (error) {
      // Cleanup is best-effort: an orphaned object is safer than failing a
      // product mutation after the database has already committed.
      console.error("Failed to delete unused R2 object", key, error);
    }
  }
}
