import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDb } from "@/server/db";
import { listCategories, listProducts } from "@/server/catalog";

export const dynamic = "force-dynamic";

const staticRoutes: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/shop", changeFrequency: "daily", priority: 0.9 },
  { path: "/categories", changeFrequency: "weekly", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
  { path: "/shipping", changeFrequency: "monthly", priority: 0.4 },
  { path: "/returns", changeFrequency: "monthly", priority: 0.4 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://store.jomla-eg.workers.dev").replace(
    /\/+$/,
    "",
  );

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${base}${route.path}`,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  try {
    const db = await getDb();
    const [products, categories] = await Promise.all([
      listProducts(db, { onlyActive: true, limit: 5000 }),
      listCategories(db),
    ]);

    for (const category of categories) {
      entries.push({
        url: `${base}${category.href}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }

    for (const product of products) {
      entries.push({
        url: `${base}/products/${product.slug}`,
        lastModified: product.createdAt ? new Date(product.createdAt) : new Date(),
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch {
    // If D1 is momentarily unavailable, still serve the static routes rather
    // than failing the whole sitemap.
  }

  return entries;
}
