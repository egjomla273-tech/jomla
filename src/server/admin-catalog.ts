import type { BatchItem } from "drizzle-orm/batch";
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  like,
  ne,
  or,
  sql,
} from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  categories,
  productImages,
  products,
  productVariants,
} from "@/server/db/schema";
import type { CategoryInput, ProductInput } from "@/server/validation";
import { fromPiastres, toPiastres } from "@/lib/utils";

export class AdminValidationError extends Error {}

export class AdminNotFoundError extends Error {}

export const ADMIN_PRODUCTS_PAGE_SIZE = 12;
export const ADMIN_PRODUCTS_MAX_PAGE_SIZE = 50;
export const ADMIN_CATEGORIES_PAGE_SIZE = 12;
export const ADMIN_CATEGORIES_MAX_PAGE_SIZE = 50;

export type AdminCategorySort =
  | "created_desc"
  | "created_asc"
  | "name_asc"
  | "name_desc"
  | "sort_asc"
  | "sort_desc";

export type AdminCategoryStatus = "all" | "active" | "inactive";

export type ListAdminCategoriesOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AdminCategoryStatus;
  sort?: AdminCategorySort;
};

export type AdminCategoryListItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  imageAlt: string;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminCategoryDetailDto = AdminCategoryListItem & {
  imageStorageKey: string;
};

export type AdminCategoryPage = {
  items: AdminCategoryListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AdminProductSort =
  | "created_desc"
  | "created_asc"
  | "name_asc"
  | "name_desc"
  | "price_asc"
  | "price_desc"
  | "stock_asc"
  | "stock_desc";

export type AdminProductStatus = "all" | "active" | "inactive";

export type ListAdminProductsOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  status?: AdminProductStatus;
  sort?: AdminProductSort;
};

export type AdminProductListItem = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  categoryId: string;
  categoryName: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  isActive: boolean;
  createdAt: string;
  imageUrl: string | null;
  imageAlt: string;
  hasVariants: boolean;
};

export type AdminProductImageDto = {
  id: string;
  url: string;
  storageKey: string;
  alt: string;
  sortOrder: number;
};

export type AdminProductVariantDto = {
  id: string;
  name: string;
  value: string;
  sku: string;
  price: number | null;
  stock: number;
  isActive: boolean;
};

export type AdminProductDetailDto = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  description: string;
  details: string[];
  price: number;
  compareAtPrice: number | null;
  sku: string;
  stockQuantity: number;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  badge: string;
  tags: string[];
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
  images: AdminProductImageDto[];
  variants: AdminProductVariantDto[];
};

export type AdminProductPage = {
  items: AdminProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

const sortMap: Record<
  AdminProductSort,
  ReturnType<typeof asc> | ReturnType<typeof desc>
> = {
  created_desc: desc(products.createdAt),
  created_asc: asc(products.createdAt),
  name_asc: asc(products.name),
  name_desc: desc(products.name),
  price_asc: asc(products.price),
  price_desc: desc(products.price),
  stock_asc: asc(products.stockQuantity),
  stock_desc: desc(products.stockQuantity),
};

export function normalizeProductSort(value: unknown): AdminProductSort {
  return typeof value === "string" && value in sortMap
    ? (value as AdminProductSort)
    : "created_desc";
}

export function normalizeProductStatus(value: unknown): AdminProductStatus {
  return value === "active" || value === "inactive" ? value : "all";
}

const categorySortMap: Record<
  AdminCategorySort,
  ReturnType<typeof asc> | ReturnType<typeof desc>
> = {
  created_desc: desc(categories.createdAt),
  created_asc: asc(categories.createdAt),
  name_asc: asc(categories.name),
  name_desc: desc(categories.name),
  sort_asc: asc(categories.sortOrder),
  sort_desc: desc(categories.sortOrder),
};

export function normalizeCategorySort(value: unknown): AdminCategorySort {
  return typeof value === "string" && value in categorySortMap
    ? (value as AdminCategorySort)
    : "sort_asc";
}

export function normalizeCategoryStatus(value: unknown): AdminCategoryStatus {
  return value === "active" || value === "inactive" ? value : "all";
}

function toCount(value: unknown) {
  return Number(value ?? 0);
}

function sanitizeSearchTerm(value: string) {
  return value.trim().slice(0, 120);
}

/** Escapes LIKE wildcards so a search term is matched literally. */
function likeTerm(value: string) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

function mapConstraintError(error: unknown): never {
  const message = error instanceof Error ? error.message : "";

  if (message.includes("categories.slug")) {
    throw new AdminValidationError(
      "رابط الفئة مستخدم قبل كده. اختاري رابط تاني.",
    );
  }
  if (message.includes("products.slug")) {
    throw new AdminValidationError(
      "رابط المنتج مستخدم قبل كده. اختاري رابط تاني.",
    );
  }
  if (message.includes("products.sku")) {
    throw new AdminValidationError(
      "رمز SKU مستخدم قبل كده في منتج تاني.",
    );
  }
  if (
    message.includes("variants_product_name_value_unique") ||
    message.includes("product_variants.product_id")
  ) {
    throw new AdminValidationError(
      "مش ممكن تكرري نفس اسم وقيمة الخيار جوه المنتج.",
    );
  }
  if (message.includes("FOREIGN KEY")) {
    throw new AdminValidationError("الفئة المختارة مش صالحة.");
  }
  if (message.includes("stock would go negative")) {
    throw new AdminValidationError("الكمية مش ممكن تكون بالسالب.");
  }

  throw error;
}

async function assertCategorySlugAvailable(
  db: Database,
  slug: string,
  excludeId?: string,
) {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      excludeId
        ? and(eq(categories.slug, slug), ne(categories.id, excludeId))
        : eq(categories.slug, slug),
    )
    .limit(1);

  if (row) {
    throw new AdminValidationError(
      "رابط الفئة مستخدم قبل كده. اختاري رابط تاني.",
    );
  }
}

export async function getAdminCategoryDetail(
  db: Database,
  id: string,
): Promise<AdminCategoryDetailDto | null> {
  const [row] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  if (!row) return null;

  const [count] = await db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .where(eq(products.categoryId, id));

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.image,
    imageAlt: row.imageAlt,
    imageStorageKey: row.imageStorageKey ?? "",
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    productCount: Number(count?.count ?? 0),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createCategory(db: Database, input: CategoryInput) {
  await assertCategorySlugAvailable(db, input.slug);

  try {
    const [row] = await db
      .insert(categories)
      .values({
        name: input.name,
        slug: input.slug,
        description: input.description ?? "",
        image: input.image || null,
        imageAlt: input.imageAlt ?? "",
        imageStorageKey: input.imageStorageKey || null,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returning({ id: categories.id });
    return row.id;
  } catch (error) {
    mapConstraintError(error);
  }
}

export async function updateCategory(
  db: Database,
  id: string,
  input: CategoryInput,
): Promise<{ removedImageStorageKeys: string[] }> {
  const existing = await getAdminCategoryDetail(db, id);

  if (!existing) {
    throw new AdminNotFoundError("الفئة مش موجودة.");
  }

  await assertCategorySlugAvailable(db, input.slug, id);

  const nextImage =
    input.image === undefined ? existing.imageUrl : input.image || null;
  const nextImageAlt =
    input.imageAlt === undefined ? existing.imageAlt : input.imageAlt;
  const nextStorageKey =
    input.imageStorageKey === undefined
      ? existing.imageStorageKey
      : input.imageStorageKey || "";
  const previousStorageKey = existing.imageStorageKey;

  try {
    await db
      .update(categories)
      .set({
        name: input.name,
        slug: input.slug,
        description: input.description ?? "",
        image: nextImage,
        imageAlt: nextImageAlt,
        imageStorageKey: nextStorageKey || null,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id));
  } catch (error) {
    mapConstraintError(error);
  }

  const removedImageStorageKeys =
    previousStorageKey && previousStorageKey !== nextStorageKey
      ? [previousStorageKey]
      : [];

  return { removedImageStorageKeys };
}

/**
 * Deletes a category only when it has no products. The database keeps an
 * `ON DELETE RESTRICT` foreign key as a second line of defence against a race
 * between the count check and the delete. Products are never cascaded.
 */
export async function deleteCategory(db: Database, id: string) {
  const existing = await getAdminCategoryDetail(db, id);

  if (!existing) {
    throw new AdminNotFoundError("الفئة مش موجودة.");
  }

  if (existing.productCount > 0) {
    throw new AdminValidationError(
      `مش ممكن تحذفي الفئة «${existing.name}» لأن فيها ${existing.productCount} منتج. انقلي المنتجات لفئة تانية الأول.`,
    );
  }

  try {
    await db.delete(categories).where(eq(categories.id, id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("FOREIGN KEY")) {
      throw new AdminValidationError(
        "مش ممكن تحذفي الفئة لأنها لسه مرتبطة بمنتجات. انقلي المنتجات لفئة تانية الأول.",
      );
    }
    throw error;
  }

  return {
    storageKeys: existing.imageStorageKey ? [existing.imageStorageKey] : [],
  };
}

export async function toggleCategoryActive(
  db: Database,
  id: string,
  isActive: boolean,
) {
  const rows = await db
    .update(categories)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(categories.id, id))
    .returning({ id: categories.id });

  if (!rows.length) {
    throw new AdminNotFoundError("الفئة مش موجودة.");
  }
}

export async function listAdminCategoriesPage(
  db: Database,
  options: ListAdminCategoriesOptions = {},
): Promise<AdminCategoryPage> {
  const pageSize = Math.min(
    Math.max(Math.floor(options.pageSize ?? ADMIN_CATEGORIES_PAGE_SIZE), 1),
    ADMIN_CATEGORIES_MAX_PAGE_SIZE,
  );
  const requestedPage = Math.max(Math.floor(options.page ?? 1), 1);
  const search = sanitizeSearchTerm(options.search ?? "");
  const status = normalizeCategoryStatus(options.status);
  const sort = normalizeCategorySort(options.sort);

  const conditions = [];

  if (search) {
    const term = likeTerm(search);
    conditions.push(
      or(
        sql`${categories.name} LIKE ${term} ESCAPE '\\'`,
        sql`${categories.slug} LIKE ${term} ESCAPE '\\'`,
      ),
    );
  }

  if (status === "active") {
    conditions.push(eq(categories.isActive, true));
  } else if (status === "inactive") {
    conditions.push(eq(categories.isActive, false));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(categories)
    .where(where);

  const total = toCount(countRow?.count);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await db
    .select({ category: categories })
    .from(categories)
    .where(where)
    .orderBy(categorySortMap[sort], desc(categories.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const ids = rows.map(({ category }) => category.id);
  const countRows = ids.length
    ? await db
        .select({
          categoryId: products.categoryId,
          count: sql<number>`count(*)`,
        })
        .from(products)
        .where(inArray(products.categoryId, ids))
        .groupBy(products.categoryId)
    : [];
  const countMap = new Map(
    countRows.map((entry) => [entry.categoryId, toCount(entry.count)]),
  );

  const items = rows.map(({ category }) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.image,
    imageAlt: category.imageAlt || category.name,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    productCount: countMap.get(category.id) ?? 0,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  }));

  return { items, total, page, pageSize, totalPages };
}

function productValues(input: ProductInput) {
  const variantsStock = input.variants.reduce(
    (total, variant) => total + variant.stock,
    0,
  );

  return {
    name: input.name,
    slug: input.slug,
    categoryId: input.categoryId,
    description: input.description,
    details: input.details,
    price: toPiastres(input.price),
    compareAtPrice:
      input.compareAtPrice !== null && input.compareAtPrice !== undefined
        ? toPiastres(input.compareAtPrice)
        : null,
    sku: input.sku || null,
    stockQuantity: input.variants.length ? variantsStock : input.stockQuantity,
    isActive: input.isActive,
    isFeatured: input.isFeatured,
    isBestSeller: input.isBestSeller,
    isNewArrival: input.isNewArrival,
    badge: input.badge || null,
    rating: input.rating ? Math.round(input.rating * 10) : 0,
    reviewCount: input.reviewCount ?? 0,
    tags: input.tags,
  };
}

function normalizedVariants(input: ProductInput) {
  const seen = new Set<string>();
  return input.variants.map((variant) => {
    const key = `${variant.name.trim()}::${variant.value.trim()}`;
    if (seen.has(key)) {
      throw new AdminValidationError(
        "مش ممكن تكرري نفس اسم وقيمة الخيار جوه المنتج.",
      );
    }
    seen.add(key);
    return variant;
  });
}

async function assertCategoryExists(db: Database, categoryId: string) {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!row) {
    throw new AdminValidationError("الفئة المختارة مش موجودة.");
  }
}

async function assertSlugAvailable(
  db: Database,
  slug: string,
  excludeId?: string,
) {
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      excludeId
        ? and(eq(products.slug, slug), ne(products.id, excludeId))
        : eq(products.slug, slug),
    )
    .limit(1);

  if (row) {
    throw new AdminValidationError("رابط المنتج مستخدم بالفعل. اختاري رابطًا آخر.");
  }
}

async function assertSkuAvailable(
  db: Database,
  sku: string | undefined,
  excludeId?: string,
) {
  if (!sku) return;

  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      excludeId
        ? and(eq(products.sku, sku), ne(products.id, excludeId))
        : eq(products.sku, sku),
    )
    .limit(1);

  if (row) {
    throw new AdminValidationError("رمز SKU مستخدم بالفعل في منتج آخر.");
  }
}

export async function createProduct(db: Database, input: ProductInput) {
  const productId = crypto.randomUUID();

  await assertCategoryExists(db, input.categoryId);
  await assertSlugAvailable(db, input.slug);
  await assertSkuAvailable(db, input.sku);

  try {
    const statements: BatchItem<"sqlite">[] = [
      db.insert(products).values({
        id: productId,
        ...productValues(input),
      }),
      ...input.images.map((image, index) =>
        db.insert(productImages).values({
          productId,
          imageUrl: image.url,
          storageKey: image.storageKey || null,
          altText: image.alt || input.name,
          sortOrder: index,
        }),
      ),
      ...normalizedVariants(input).map((variant) =>
        db.insert(productVariants).values({
          productId,
          name: variant.name,
          value: variant.value,
          sku: variant.sku || null,
          price:
            variant.price !== null && variant.price !== undefined
              ? toPiastres(variant.price)
              : null,
          stockQuantity: variant.stock,
          isActive: variant.isActive,
        }),
      ),
    ];

    await db.batch(
      statements as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]],
    );
    return productId;
  } catch (error) {
    mapConstraintError(error);
  }
}

export async function updateProduct(
  db: Database,
  id: string,
  input: ProductInput,
): Promise<{ removedImageStorageKeys: string[] }> {
  const existing = await getAdminProduct(db, id);

  if (!existing) {
    throw new AdminNotFoundError("المنتج مش موجود.");
  }

  await assertCategoryExists(db, input.categoryId);
  await assertSlugAvailable(db, input.slug, id);
  await assertSkuAvailable(db, input.sku, id);

  const variants = normalizedVariants(input);
  const existingVariantIds = new Set(
    existing.variants.map((variant) => variant.id),
  );
  const incomingVariantIds = new Set(
    variants
      .map((variant) => variant.id)
      .filter((variantId): variantId is string => Boolean(variantId)),
  );

  const removedVariantIds = existing.variants
    .filter((variant) => !incomingVariantIds.has(variant.id))
    .map((variant) => variant.id);

  const keptImages = new Set(
    input.images
      .map((image) => image.storageKey)
      .filter((key): key is string => Boolean(key)),
  );
  const removedImageStorageKeys = existing.images
    .map((image) => image.storageKey)
    .filter((key): key is string => Boolean(key))
    .filter((key) => !keptImages.has(key));

  try {
    const statements: BatchItem<"sqlite">[] = [
      db
        .update(products)
        .set({ ...productValues(input), updatedAt: new Date() })
        .where(eq(products.id, id)),
      db.delete(productImages).where(eq(productImages.productId, id)),
      ...input.images.map((image, index) =>
        db.insert(productImages).values({
          productId: id,
          imageUrl: image.url,
          storageKey: image.storageKey || null,
          altText: image.alt || input.name,
          sortOrder: index,
        }),
      ),
    ];

    if (removedVariantIds.length) {
      statements.push(
        db
          .delete(productVariants)
          .where(
            and(
              eq(productVariants.productId, id),
              inArray(productVariants.id, removedVariantIds),
            ),
          ),
      );
    }

    for (const variant of variants) {
      const variantId = variant.id || "";
      const values = {
        name: variant.name,
        value: variant.value,
        sku: variant.sku || null,
        price:
          variant.price !== null && variant.price !== undefined
            ? toPiastres(variant.price)
            : null,
        stockQuantity: variant.stock,
        isActive: variant.isActive,
      };

      if (variantId && existingVariantIds.has(variantId)) {
        statements.push(
          db
            .update(productVariants)
            .set(values)
            .where(
              and(
                eq(productVariants.id, variantId),
                eq(productVariants.productId, id),
              ),
            ),
        );
      } else {
        statements.push(
          db.insert(productVariants).values({ productId: id, ...values }),
        );
      }
    }

    await db.batch(
      statements as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]],
    );

    return { removedImageStorageKeys };
  } catch (error) {
    mapConstraintError(error);
  }
}

/**
 * Deletes a product. Order history is preserved because `order_items` keeps a
 * denormalized snapshot and its `product_id` / `variant_id` foreign keys use
 * `ON DELETE SET NULL`. Image storage keys are returned so the caller can clean
 * up R2 objects that are no longer referenced by any product.
 */
export async function deleteProduct(db: Database, id: string) {
  const existing = await getAdminProduct(db, id);
  if (!existing) {
    throw new AdminNotFoundError("المنتج مش موجود.");
  }

  await db.delete(products).where(eq(products.id, id));

  return {
    storageKeys: existing.images
      .map((image) => image.storageKey)
      .filter((key): key is string => Boolean(key)),
  };
}

export async function toggleProductActive(
  db: Database,
  id: string,
  isActive: boolean,
) {
  const rows = await db
    .update(products)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning({ id: products.id });

  if (!rows.length) {
    throw new AdminNotFoundError("المنتج مش موجود.");
  }
}

/**
 * Updates the inventory of a product without variants. Variant-based products
 * derive their stock from variants, so a direct update would be ignored by the
 * storefront and is rejected to keep a single inventory source of truth.
 */
export async function updateProductStock(
  db: Database,
  id: string,
  stockQuantity: number,
) {
  const [variant] = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(eq(productVariants.productId, id))
    .limit(1);

  if (variant) {
    throw new AdminValidationError(
      "المنتج ده فيه خيارات. عدّلي مخزون كل خيار من صفحة تعديل المنتج.",
    );
  }

  const rows = await db
    .update(products)
    .set({ stockQuantity, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning({ id: products.id, stockQuantity: products.stockQuantity });

  if (!rows.length) {
    throw new AdminNotFoundError("المنتج مش موجود.");
  }

  return rows[0];
}

async function buildUniqueCopySlug(db: Database, base: string) {
  const root = base.replace(/-copy(?:-\d+)?$/, "") || "product";

  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const candidate =
      attempt === 1 ? `${root}-copy` : `${root}-copy-${attempt}`;
    const [row] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, candidate))
      .limit(1);
    if (!row) return candidate;
  }

  return `${root}-copy-${Date.now()}`;
}

export async function duplicateProduct(db: Database, id: string) {
  const existing = await getAdminProduct(db, id);
  if (!existing) {
    throw new AdminNotFoundError("المنتج مش موجود.");
  }

  const { product } = existing;
  const slug = await buildUniqueCopySlug(db, product.slug);

  const input: ProductInput = {
    name: `${product.name} (نسخة)`,
    slug,
    categoryId: product.categoryId,
    description: product.description,
    details: product.details ?? [],
    price: fromPiastres(product.price),
    compareAtPrice:
      product.compareAtPrice === null
        ? null
        : fromPiastres(product.compareAtPrice),
    sku: "",
    stockQuantity: product.stockQuantity,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    isNewArrival: product.isNewArrival,
    badge: product.badge ?? "",
    tags: product.tags ?? [],
    rating: product.rating ? product.rating / 10 : undefined,
    reviewCount: product.reviewCount,
    images: existing.images.map((image) => ({
      url: image.imageUrl,
      storageKey: image.storageKey ?? "",
      alt: image.altText,
    })),
    variants: existing.variants.map((variant) => ({
      name: variant.name,
      value: variant.value,
      sku: variant.sku ?? "",
      price:
        variant.price === null ? null : fromPiastres(variant.price),
      stock: variant.stockQuantity,
      isActive: variant.isActive,
    })),
  };

  return createProduct(db, input);
}

export async function listAdminProductsPage(
  db: Database,
  options: ListAdminProductsOptions = {},
): Promise<AdminProductPage> {
  const pageSize = Math.min(
    Math.max(Math.floor(options.pageSize ?? ADMIN_PRODUCTS_PAGE_SIZE), 1),
    ADMIN_PRODUCTS_MAX_PAGE_SIZE,
  );
  const requestedPage = Math.max(Math.floor(options.page ?? 1), 1);
  const search = sanitizeSearchTerm(options.search ?? "");
  const status = normalizeProductStatus(options.status);
  const sort = normalizeProductSort(options.sort);
  const categoryId = options.categoryId?.trim();

  const conditions = [];

  if (search) {
    const term = likeTerm(search);
    conditions.push(
      or(
        sql`${products.name} LIKE ${term} ESCAPE '\\'`,
        sql`${products.slug} LIKE ${term} ESCAPE '\\'`,
        sql`${products.sku} LIKE ${term} ESCAPE '\\'`,
        sql`${products.description} LIKE ${term} ESCAPE '\\'`,
      ),
    );
  }

  if (categoryId) {
    conditions.push(eq(products.categoryId, categoryId));
  }

  if (status === "active") {
    conditions.push(eq(products.isActive, true));
  } else if (status === "inactive") {
    conditions.push(eq(products.isActive, false));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .where(where);

  const total = toCount(countRow?.count);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await db
    .select({
      product: products,
      categoryName: categories.name,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(where)
    .orderBy(sortMap[sort], desc(products.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const ids = rows.map((row) => row.product.id);

  const [imageRows, variantRows] = ids.length
    ? await Promise.all([
        db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, ids))
          .orderBy(asc(productImages.sortOrder)),
        db
          .select({ productId: productVariants.productId })
          .from(productVariants)
          .where(inArray(productVariants.productId, ids))
          .groupBy(productVariants.productId),
      ])
    : [[], []];

  const variantProductIds = new Set(
    variantRows.map((row) => row.productId),
  );

  const items = rows.map(({ product, categoryName }) => {
    const images = imageRows.filter(
      (image) => image.productId === product.id,
    );
    const firstImage = images[0];

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      categoryId: product.categoryId,
      categoryName,
      price: fromPiastres(product.price),
      compareAtPrice:
        product.compareAtPrice === null
          ? null
          : fromPiastres(product.compareAtPrice),
      stockQuantity: product.stockQuantity,
      isActive: product.isActive,
      createdAt: product.createdAt.toISOString(),
      imageUrl: firstImage?.imageUrl ?? null,
      imageAlt: firstImage?.altText || product.name,
      hasVariants: variantProductIds.has(product.id),
    } satisfies AdminProductListItem;
  });

  return { items, total, page, pageSize, totalPages };
}

export async function getAdminProductDetail(
  db: Database,
  id: string,
): Promise<AdminProductDetailDto | null> {
  const [row] = await db
    .select({
      product: products,
      categoryName: categories.name,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.id, id))
    .limit(1);

  if (!row) return null;

  const [images, variants] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.name), asc(productVariants.value)),
  ]);

  const { product } = row;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    categoryName: row.categoryName,
    description: product.description,
    details: product.details ?? [],
    price: fromPiastres(product.price),
    compareAtPrice:
      product.compareAtPrice === null
        ? null
        : fromPiastres(product.compareAtPrice),
    sku: product.sku ?? "",
    stockQuantity: product.stockQuantity,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    isNewArrival: product.isNewArrival,
    badge: product.badge ?? "",
    tags: product.tags ?? [],
    rating: product.rating ? product.rating / 10 : 0,
    reviewCount: product.reviewCount,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    images: images.map((image) => ({
      id: image.id,
      url: image.imageUrl,
      storageKey: image.storageKey ?? "",
      alt: image.altText,
      sortOrder: image.sortOrder,
    })),
    variants: variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      value: variant.value,
      sku: variant.sku ?? "",
      price:
        variant.price === null ? null : fromPiastres(variant.price),
      stock: variant.stockQuantity,
      isActive: variant.isActive,
    })),
  };
}

export async function getAdminProduct(db: Database, id: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!product) return null;

  const [images, variants] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(productImages.sortOrder),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(productVariants.name),
  ]);

  return { product, images, variants };
}

export async function listAdminProducts(
  db: Database,
  search?: string,
) {
  const term = search?.trim();
  const rows = await db
    .select({
      product: products,
      categoryName: categories.name,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      term
        ? or(
            like(products.name, `%${term}%`),
            like(products.sku, `%${term}%`),
          )
        : undefined,
    )
    .orderBy(products.createdAt);

  return rows;
}

export async function categoryHasProducts(db: Database, id: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .where(and(eq(products.categoryId, id)))
    .limit(1);
  return Number(row?.count ?? 0) > 0;
}
