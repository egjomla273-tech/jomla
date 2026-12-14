import { and, asc, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  categories,
  productImages,
  productVariants,
  products,
  type CategoryRecord,
  type ProductImageRecord,
  type ProductRecord,
  type ProductVariantRecord,
} from "@/server/db/schema";
import type { Category, Product } from "@/types";
import { fromPiastres } from "@/lib/utils";
import { chunkArray } from "@/lib/cart";

const fallbackCategoryImage = "/images/category-makeup.jpg";

/**
 * D1 rejects queries with more than ~100 bound parameters. Product hydration
 * looks up images and variants by product id, so large listings (shop, search,
 * sitemap, catalog API) must be chunked instead of using one `IN (...)`.
 */
const D1_IN_BATCH_SIZE = 90;

export function mapCategory(
  row: CategoryRecord,
  productCount = 0,
): Category {
  const image = row.image || fallbackCategoryImage;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    longDescription: row.description,
    image,
    alt: row.imageAlt || row.name,
    banner: image,
    productCount,
    href: `/categories/${row.slug}`,
    isActive: row.isActive,
    homeFeatured: true,
  };
}

export function mapProduct(
  row: ProductRecord,
  images: ProductImageRecord[],
  variants: ProductVariantRecord[],
  categoryName = "",
  categorySlug = "",
): Product {
  const mappedImages = images
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((image) => image.imageUrl)
    .filter(Boolean);

  const imageUrls = mappedImages.length
    ? mappedImages
    : [fallbackCategoryImage];

  const activeVariants = variants.filter((variant) => variant.isActive);

  const mappedVariants = activeVariants.map((variant) => ({
    id: variant.id,
    options: { variant: variant.id },
    stock: variant.stockQuantity,
    price: variant.price
      ? fromPiastres(variant.price)
      : fromPiastres(row.price),
    label: `${variant.name}: ${variant.value}`,
  }));

  const optionName =
    activeVariants.length > 0 ? activeVariants[0].name : "الخيار";

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    categoryId: row.categoryId,
    categoryName,
    categoryHref: categorySlug ? `/categories/${categorySlug}` : undefined,
    price: fromPiastres(row.price),
    oldPrice: row.compareAtPrice
      ? fromPiastres(row.compareAtPrice)
      : undefined,
    images: imageUrls,
    alt: images[0]?.altText || row.name,
    description: row.description,
    details: row.details ?? [],
    badge: row.badge ?? undefined,
    rating: row.rating ? row.rating / 10 : undefined,
    reviewCount: row.reviewCount || undefined,
    options:
      mappedVariants.length > 0
        ? [
            {
              id: "variant",
              name: optionName,
              values: activeVariants.map((variant) => ({
                id: variant.id,
                label: variant.value,
              })),
            },
          ]
        : undefined,
    variants: mappedVariants.length ? mappedVariants : undefined,
    stock: variants.length
      ? mappedVariants.reduce((total, variant) => total + variant.stock, 0)
      : row.stockQuantity,
    sku: row.sku ?? undefined,
    featured: row.isFeatured,
    bestSeller: row.isBestSeller,
    newArrival: row.isNewArrival,
    tags: row.tags ?? [],
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listCategories(
  db: Database,
  options: { includeInactive?: boolean } = {},
): Promise<Category[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(options.includeInactive ? undefined : eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));

  const counts = await db
    .select({
      categoryId: products.categoryId,
      count: sql<number>`count(*)`,
    })
    .from(products)
    .where(eq(products.isActive, true))
    .groupBy(products.categoryId);

  const countMap = new Map(
    counts.map((entry) => [entry.categoryId, Number(entry.count)]),
  );

  return rows.map((row) => mapCategory(row, countMap.get(row.id) ?? 0));
}

export async function getCategoryBySlug(db: Database, slug: string) {
  const [row] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.isActive, true)))
    .limit(1);

  if (!row) return null;

  const [count] = await db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .where(
      and(eq(products.categoryId, row.id), eq(products.isActive, true)),
    );

  return mapCategory(row, Number(count?.count ?? 0));
}

export async function getCategoryById(db: Database, id: string) {
  const [row] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.isActive, true)))
    .limit(1);

  return row ? mapCategory(row, 0) : null;
}

export async function listProductRows(
  db: Database,
  options: {
    categoryId?: string;
    onlyActive?: boolean;
    featured?: boolean;
    bestSeller?: boolean;
    newArrival?: boolean;
    limit?: number;
    search?: string;
  } = {},
) {
  const conditions = [];

  if (options.onlyActive !== false) {
    conditions.push(eq(products.isActive, true));
    conditions.push(eq(categories.isActive, true));
  }
  if (options.categoryId) {
    conditions.push(eq(products.categoryId, options.categoryId));
  }
  if (options.featured) {
    conditions.push(eq(products.isFeatured, true));
  }
  if (options.bestSeller) {
    conditions.push(eq(products.isBestSeller, true));
  }
  if (options.newArrival) {
    conditions.push(eq(products.isNewArrival, true));
  }
  if (options.search?.trim()) {
    const term = `%${options.search.trim()}%`;
    conditions.push(
      or(
        like(products.name, term),
        like(products.slug, term),
        like(products.description, term),
        like(products.sku, term),
      ),
    );
  }

  const query = db
    .select({
      product: products,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(products.isFeatured), desc(products.createdAt));

  const rows = options.limit ? await query.limit(options.limit) : await query;

  return rows;
}

export async function hydrateProducts(
  db: Database,
  rows: Array<{
    product: ProductRecord;
    categoryName: string;
    categorySlug?: string;
  }>,
): Promise<Product[]> {
  if (!rows.length) return [];

  const ids = rows.map((row) => row.product.id);
  const batches = chunkArray(ids, D1_IN_BATCH_SIZE);

  const [imageGroups, variantGroups] = await Promise.all([
    Promise.all(
      batches.map((batch) =>
        db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, batch))
          .orderBy(asc(productImages.sortOrder)),
      ),
    ),
    Promise.all(
      batches.map((batch) =>
        db
          .select()
          .from(productVariants)
          .where(inArray(productVariants.productId, batch))
          .orderBy(asc(productVariants.name), asc(productVariants.value)),
      ),
    ),
  ]);

  const imageRows = imageGroups.flat();
  const variantRows = variantGroups.flat();

  return rows.map((row) =>
    mapProduct(
      row.product,
      imageRows.filter((image) => image.productId === row.product.id),
      variantRows.filter((variant) => variant.productId === row.product.id),
      row.categoryName,
      row.categorySlug,
    ),
  );
}

export async function listProducts(
  db: Database,
  options: Parameters<typeof listProductRows>[1] = {},
): Promise<Product[]> {
  const rows = await listProductRows(db, options);
  return hydrateProducts(db, rows);
}

export async function getProductBySlug(db: Database, slug: string) {
  const [row] = await db
    .select({
      product: products,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.slug, slug),
        eq(products.isActive, true),
        eq(categories.isActive, true),
      ),
    )
    .limit(1);

  if (!row) return null;

  const [product] = await hydrateProducts(db, [row]);
  return product ?? null;
}

export async function getProductById(db: Database, id: string) {
  const [row] = await db
    .select({
      product: products,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.id, id),
        eq(products.isActive, true),
        eq(categories.isActive, true),
      ),
    )
    .limit(1);

  if (!row) return null;
  const [product] = await hydrateProducts(db, [row]);
  return product ?? null;
}

export async function getRelatedProducts(
  db: Database,
  product: Product,
  limit = 4,
) {
  const sameCategory = await listProducts(db, {
    categoryId: product.categoryId,
    limit: limit + 1,
  });

  const filtered = sameCategory.filter((item) => item.id !== product.id);

  if (filtered.length >= limit) return filtered.slice(0, limit);

  const fallback = await listProducts(db, { limit: limit + 4 });
  const extras = fallback.filter(
    (item) =>
      item.id !== product.id &&
      !filtered.some((existing) => existing.id === item.id),
  );

  return [...filtered, ...extras].slice(0, limit);
}

export async function getHomeCatalog(db: Database) {
  const [categoryList, featured, newArrivals, bestSellers] = await Promise.all([
    listCategories(db),
    listProducts(db, { featured: true, limit: 8 }),
    listProducts(db, { newArrival: true, limit: 8 }),
    listProducts(db, { bestSeller: true, limit: 8 }),
  ]);

  return { categories: categoryList, featured, newArrivals, bestSellers };
}

export async function searchCatalog(
  db: Database,
  query: string,
  limit = 20,
) {
  if (!query.trim()) return [];
  return listProducts(db, { search: query, limit });
}
