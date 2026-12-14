import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import {
  Miniflare,
  convertV4MiniflareOptions,
} from "miniflare";
import { drizzle } from "drizzle-orm/d1";
import { eq } from "drizzle-orm";
import * as schema from "@/server/db/schema";
import type { Database } from "@/server/db";
import type { CategoryInput, ProductInput } from "@/server/validation";
import {
  AdminNotFoundError,
  AdminValidationError,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  getAdminCategoryDetail,
  listAdminCategoriesPage,
  listAdminProductsPage,
  toggleCategoryActive,
  updateCategory,
} from "@/server/admin-catalog";
import { getCategoryBySlug, listCategories } from "@/server/catalog";

const migrationsDir = path.join(process.cwd(), "migrations");

let miniflare: Miniflare;
let db: Database;
let tempDir: string;
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${counter}-${Math.random().toString(16).slice(2, 8)}`;
}

async function applyMigrations(
  d1: Awaited<ReturnType<Miniflare["getD1Database"]>>,
) {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    for (const statement of sql.split("--> statement-breakpoint")) {
      const trimmed = statement.trim();
      if (trimmed) await d1.prepare(trimmed).run();
    }
  }
}

function categoryInput(
  overrides: Partial<CategoryInput> = {},
): CategoryInput {
  return {
    name: unique("فئة"),
    slug: unique("category"),
    description: "",
    image: "",
    imageAlt: "",
    imageStorageKey: "",
    isActive: true,
    sortOrder: 0,
    ...overrides,
  };
}

async function seedCategory(overrides: Partial<CategoryInput> = {}) {
  return createCategory(db, categoryInput(overrides));
}

function productInput(
  categoryId: string,
  overrides: Partial<ProductInput> = {},
): ProductInput {
  return {
    name: unique("Product"),
    slug: unique("product"),
    categoryId,
    description: "وصف تجريبي كافٍ لمنتج اختبار متكامل.",
    details: [],
    price: 100,
    compareAtPrice: null,
    sku: "",
    stockQuantity: 10,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    badge: "",
    tags: [],
    images: [],
    variants: [],
    ...overrides,
  };
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "jomla-category-test-"));
  miniflare = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: `export default { async fetch() { return new Response("ok"); } };`,
      compatibilityDate: "2026-12-09",
      d1Databases: ["DB"],
      r2Buckets: ["R2_IMAGES"],
      persist: { path: tempDir },
    }),
  );

  const d1 = await miniflare.getD1Database("DB");
  await applyMigrations(d1);
  db = drizzle(d1 as never, { schema }) as unknown as Database;
});

after(async () => {
  await miniflare?.dispose();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("admin categories data layer", () => {
  test("creates a category with image metadata and reads it back", async () => {
    const input = categoryInput({
      name: "ميك أب",
      slug: unique("makeup"),
      description: "كل مستحضرات الميك أب",
      image: "/api/images/products/category.png",
      imageAlt: "صورة مستحضرات ميك أب",
      imageStorageKey: "products/category.png",
      sortOrder: 4,
      isActive: true,
    });

    const id = await createCategory(db, input);
    const detail = await getAdminCategoryDetail(db, id);

    assert.ok(detail);
    assert.equal(detail.name, input.name);
    assert.equal(detail.slug, input.slug);
    assert.equal(detail.description, input.description);
    assert.equal(detail.imageUrl, input.image);
    assert.equal(detail.imageAlt, input.imageAlt);
    assert.equal(detail.imageStorageKey, input.imageStorageKey);
    assert.equal(detail.sortOrder, 4);
    assert.equal(detail.isActive, true);
    assert.equal(detail.productCount, 0);
  });

  test("rejects duplicate category slugs on create and update", async () => {
    const first = await seedCategory({ slug: unique("shared-slug") });
    const firstDetail = await getAdminCategoryDetail(db, first);
    assert.ok(firstDetail);

    await assert.rejects(
      () => seedCategory({ slug: firstDetail.slug }),
      AdminValidationError,
    );

    const second = await seedCategory();
    await assert.rejects(
      () =>
        updateCategory(db, second, categoryInput({ slug: firstDetail.slug })),
      AdminValidationError,
    );
  });

  test("lists, searches, filters, sorts and paginates categories", async () => {
    const token = unique("Group");
    const alphaId = await seedCategory({
      name: `Alpha ${token}`,
      slug: unique("alpha-category"),
      sortOrder: 30,
      isActive: true,
    });
    const betaId = await seedCategory({
      name: `Beta ${token}`,
      slug: unique("beta-category"),
      sortOrder: 10,
      isActive: false,
    });
    await seedCategory({
      name: `Gamma ${token}`,
      slug: unique("gamma-category"),
      sortOrder: 20,
      isActive: true,
    });

    await createProduct(db, productInput(alphaId, { isActive: true }));
    await createProduct(db, productInput(alphaId, { isActive: false }));

    const byName = await listAdminCategoriesPage(db, {
      search: `Alpha ${token}`,
      pageSize: 50,
    });
    assert.equal(byName.total, 1);
    assert.equal(byName.items[0]?.productCount, 2);

    const bySlug = await listAdminCategoriesPage(db, {
      search: "beta-category",
      pageSize: 50,
    });
    assert.equal(bySlug.total, 1);
    assert.equal(bySlug.items[0]?.id, betaId);

    const inactive = await listAdminCategoriesPage(db, {
      status: "inactive",
      pageSize: 50,
    });
    assert.ok(inactive.items.every((item) => !item.isActive));

    const sortAsc = await listAdminCategoriesPage(db, {
      sort: "sort_asc",
      pageSize: 50,
    });
    assert.deepEqual(
      sortAsc.items.map((item) => item.sortOrder),
      [...sortAsc.items.map((item) => item.sortOrder)].sort((a, b) => a - b),
    );

    const sortDesc = await listAdminCategoriesPage(db, {
      sort: "sort_desc",
      pageSize: 50,
    });
    assert.deepEqual(
      sortDesc.items.map((item) => item.sortOrder),
      [...sortDesc.items.map((item) => item.sortOrder)].sort((a, b) => b - a),
    );

    const nameAsc = await listAdminCategoriesPage(db, {
      search: token,
      sort: "name_asc",
      pageSize: 2,
      page: 1,
    });
    assert.equal(nameAsc.items.length, 2);
    assert.equal(nameAsc.totalPages, 2);
    assert.equal(nameAsc.items[0]?.name, `Alpha ${token}`);

    const pageTwo = await listAdminCategoriesPage(db, {
      search: token,
      sort: "name_asc",
      pageSize: 2,
      page: 2,
    });
    assert.equal(pageTwo.items.length, 1);
    assert.equal(pageTwo.page, 2);
  });

  test("sorts categories by creation date", async () => {
    const older = await seedCategory({ name: unique("Older") });
    const newer = await seedCategory({ name: unique("Newer") });

    await db
      .update(schema.categories)
      .set({ createdAt: new Date("2024-01-01T00:00:00Z") })
      .where(eq(schema.categories.id, older));
    await db
      .update(schema.categories)
      .set({ createdAt: new Date("2026-01-01T00:00:00Z") })
      .where(eq(schema.categories.id, newer));

    const desc = await listAdminCategoriesPage(db, {
      search: "Older",
      sort: "created_desc",
    });
    assert.equal(desc.total, 1);
    const asc = await listAdminCategoriesPage(db, {
      search: "Newer",
      sort: "created_asc",
    });
    assert.equal(asc.items[0]?.id, newer);

    const allDesc = await listAdminCategoriesPage(db, {
      sort: "created_desc",
      pageSize: 50,
    });
    const newerIndex = allDesc.items.findIndex((item) => item.id === newer);
    const olderIndex = allDesc.items.findIndex((item) => item.id === older);
    assert.ok(newerIndex >= 0 && olderIndex >= 0);
    assert.ok(newerIndex < olderIndex);
  });

  test("updates category fields while preserving omitted image data", async () => {
    const id = await seedCategory({
      name: "فئة قديمة",
      image: "/api/images/products/preserved.png",
      imageAlt: "نص بديل قديم",
      imageStorageKey: "products/preserved.png",
    });

    const result = await updateCategory(db, id, {
      ...categoryInput({ name: "فئة محدثة" }),
      image: undefined,
      imageAlt: undefined,
      imageStorageKey: undefined,
    });

    assert.deepEqual(result.removedImageStorageKeys, []);

    const detail = await getAdminCategoryDetail(db, id);
    assert.ok(detail);
    assert.equal(detail.name, "فئة محدثة");
    assert.equal(detail.imageUrl, "/api/images/products/preserved.png");
    assert.equal(detail.imageAlt, "نص بديل قديم");
    assert.equal(detail.imageStorageKey, "products/preserved.png");
  });

  test("returns replaced image keys for cleanup", async () => {
    const id = await seedCategory({
      image: "/api/images/products/old.png",
      imageAlt: "قديم",
      imageStorageKey: "products/old.png",
    });

    const result = await updateCategory(
      db,
      id,
      categoryInput({
        image: "/api/images/products/new.png",
        imageAlt: "جديد",
        imageStorageKey: "products/new.png",
      }),
    );

    assert.deepEqual(result.removedImageStorageKeys, ["products/old.png"]);

    const cleared = await updateCategory(
      db,
      id,
      categoryInput({ image: "", imageAlt: "", imageStorageKey: "" }),
    );
    assert.deepEqual(cleared.removedImageStorageKeys, ["products/new.png"]);

    const detail = await getAdminCategoryDetail(db, id);
    assert.ok(detail);
    assert.equal(detail.imageUrl, null);
    assert.equal(detail.imageStorageKey, "");
  });

  test("activates and deactivates a category", async () => {
    const id = await seedCategory({ isActive: true });

    await toggleCategoryActive(db, id, false);
    let detail = await getAdminCategoryDetail(db, id);
    assert.equal(detail?.isActive, false);

    await toggleCategoryActive(db, id, true);
    detail = await getAdminCategoryDetail(db, id);
    assert.equal(detail?.isActive, true);

    await assert.rejects(
      () => toggleCategoryActive(db, "missing-category", false),
      AdminNotFoundError,
    );
  });

  test("blocks deletion while products exist and never cascades products", async () => {
    const categoryId = await seedCategory({
      image: "/api/images/products/category-delete.png",
      imageAlt: "للحذف",
      imageStorageKey: "products/category-delete.png",
    });
    const productId = await createProduct(db, productInput(categoryId));

    await assert.rejects(
      () => deleteCategory(db, categoryId),
      (error: unknown) =>
        error instanceof AdminValidationError &&
        /منتج/.test(error.message),
    );

    const detail = await getAdminCategoryDetail(db, categoryId);
    assert.ok(detail);
    assert.equal(detail.productCount, 1);

    const products = await listAdminProductsPage(db, { categoryId });
    assert.equal(products.total, 1);
    assert.equal(products.items[0]?.id, productId);

    await deleteProduct(db, productId);
    const result = await deleteCategory(db, categoryId);

    assert.deepEqual(result.storageKeys, [
      "products/category-delete.png",
    ]);
    assert.equal(await getAdminCategoryDetail(db, categoryId), null);
  });

  test("keeps a shared image referenced by another category", async () => {
    const key = "products/shared-category.png";
    const first = await seedCategory({
      image: "/api/images/products/shared-category.png",
      imageAlt: "مشتركة",
      imageStorageKey: key,
    });
    const second = await seedCategory({
      image: "/api/images/products/shared-category.png",
      imageAlt: "مشتركة",
      imageStorageKey: key,
    });

    await deleteCategory(db, first);

    const remaining = await getAdminCategoryDetail(db, second);
    assert.ok(remaining);
    assert.equal(remaining.imageStorageKey, key);
  });

  test("new categories are available to products and the storefront immediately", async () => {
    const name = unique("فئة المنتجات");
    const slug = unique("storefront-category");
    const categoryId = await createCategory(
      db,
      categoryInput({ name, slug, isActive: true }),
    );

    const productId = await createProduct(db, productInput(categoryId));
    const listing = await listAdminProductsPage(db, { categoryId });
    assert.equal(listing.total, 1);
    assert.equal(listing.items[0]?.categoryId, categoryId);
    assert.equal(listing.items[0]?.id, productId);

    const storefrontCategories = await listCategories(db);
    assert.ok(storefrontCategories.some((item) => item.id === categoryId));

    const storefrontCategory = await getCategoryBySlug(db, slug);
    assert.ok(storefrontCategory);
    assert.equal(storefrontCategory.productCount, 1);
    assert.equal(storefrontCategory.alt, name);

    await toggleCategoryActive(db, categoryId, false);
    assert.equal(await getCategoryBySlug(db, slug), null);
  });
});
