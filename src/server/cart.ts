import { eq, inArray } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  categories,
  productImages,
  productVariants,
  products,
} from "@/server/db/schema";
import { mapProduct } from "@/server/catalog";
import { CART_MAX_LINES, chunkArray, parseCartLines } from "@/lib/cart";
import {
  resolveCartLinesFromCatalog,
  type CartCatalog,
  type CartCatalogEntry,
} from "@/lib/cart-resolution";
import type { CartResolution } from "@/types";

const emptyResolution: CartResolution = { items: [], issues: [], lines: [] };

/**
 * D1 rejects statements that bind more than 100 parameters. Each `IN (...)`
 * placeholder is one bound parameter, so product ids are queried in batches
 * with headroom left for any additional predicates.
 */
const D1_IN_BATCH_SIZE = 90;

function assertWithinD1Batch(ids: string[]) {
  if (ids.length > CART_MAX_LINES) {
    throw new Error("Cart exceeds the maximum number of lines");
  }
}

/**
 * Resolves untrusted client cart lines against the D1 catalog.
 * Stock is only read here; adding to a cart never reserves or deducts it.
 */
export async function resolveCartLines(
  db: Database,
  input: unknown,
): Promise<CartResolution> {
  const lines = parseCartLines(input);
  if (lines.length === 0) return emptyResolution;

  const productIds = Array.from(new Set(lines.map((line) => line.productId)));
  assertWithinD1Batch(productIds);

  const batches = chunkArray(productIds, D1_IN_BATCH_SIZE);

  const [productRows, imageRows, variantRows] = await Promise.all([
    Promise.all(
      batches.map((batch) =>
        db
          .select({
            product: products,
            categoryName: categories.name,
            categorySlug: categories.slug,
            categoryIsActive: categories.isActive,
          })
          .from(products)
          .leftJoin(categories, eq(products.categoryId, categories.id))
          .where(inArray(products.id, batch)),
      ),
    ).then((groups) => groups.flat()),
    Promise.all(
      batches.map((batch) =>
        db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, batch)),
      ),
    ).then((groups) => groups.flat()),
    Promise.all(
      batches.map((batch) =>
        db
          .select()
          .from(productVariants)
          .where(inArray(productVariants.productId, batch)),
      ),
    ).then((groups) => groups.flat()),
  ]);

  const catalog: CartCatalog = new Map<string, CartCatalogEntry>(
    productRows.map((row) => {
      const images = imageRows.filter(
        (image) => image.productId === row.product.id,
      );
      const variants = variantRows.filter(
        (variant) => variant.productId === row.product.id,
      );

      return [
        row.product.id,
        {
          product: mapProduct(
            row.product,
            images,
            variants,
            row.categoryName ?? "",
            row.categorySlug ?? "",
          ),
          isActive: row.product.isActive,
          categoryInactive: row.categoryIsActive === false,
          hasVariants: variants.length > 0,
          variantStatus: new Map(
            variants.map((variant) => [
              variant.id,
              variant.isActive ? ("active" as const) : ("inactive" as const),
            ]),
          ),
        },
      ];
    }),
  );

  return resolveCartLinesFromCatalog(lines, catalog);
}
