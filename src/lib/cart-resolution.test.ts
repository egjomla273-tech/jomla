import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveCartLinesFromCatalog,
  type CartCatalog,
  type CartCatalogEntry,
  type CartVariantStatus,
} from "@/lib/cart-resolution";
import type { Product, ProductVariant } from "@/types";

function makeProduct(
  id: string,
  overrides: Partial<Product> = {},
): Product {
  return {
    id,
    slug: id,
    name: `منتج ${id}`,
    categoryId: "category",
    price: 250,
    images: ["/images/placeholder.jpg"],
    alt: `منتج ${id}`,
    description: "",
    details: [],
    stock: 5,
    ...overrides,
  };
}

function makeEntry(
  product: Product,
  options: {
    isActive?: boolean;
    categoryInactive?: boolean;
    hasVariants?: boolean;
    variantStatus?: Record<string, CartVariantStatus>;
  } = {},
): CartCatalogEntry {
  const variants = product.variants ?? [];

  return {
    product,
    isActive: options.isActive ?? true,
    categoryInactive: options.categoryInactive ?? false,
    hasVariants: options.hasVariants ?? variants.length > 0,
    variantStatus: new Map(
      Object.entries(
        options.variantStatus ??
          Object.fromEntries(
            variants.map((variant) => [variant.id, "active" as const]),
          ),
      ),
    ),
  };
}

function catalogOf(entries: CartCatalogEntry[]): CartCatalog {
  return new Map(entries.map((entry) => [entry.product.id, entry]));
}

const variant = (
  id: string,
  options: Partial<ProductVariant> = {},
): ProductVariant => ({
  id,
  options: { variant: id },
  stock: 5,
  label: `لون: ${id}`,
  ...options,
});

test("uses D1 product price and stock instead of client values", () => {
  const product = makeProduct("p1", { price: 199.5, stock: 4 });
  const result = resolveCartLinesFromCatalog(
    [{ productId: "p1", variantId: null, quantity: 2 }],
    catalogOf([makeEntry(product)]),
  );

  assert.equal(result.issues.length, 0);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].unitPrice, 199.5);
  assert.equal(result.items[0].lineTotal, 399);
  assert.equal(result.items[0].maxStock, 4);
  assert.deepEqual(result.lines, [
    { productId: "p1", variantId: null, quantity: 2 },
  ]);
});

test("quantity is capped at current stock", () => {
  const product = makeProduct("p1", { stock: 3 });
  const result = resolveCartLinesFromCatalog(
    [{ productId: "p1", variantId: null, quantity: 9 }],
    catalogOf([makeEntry(product)]),
  );

  assert.equal(result.items[0].quantity, 3);
  assert.equal(result.lines[0].quantity, 3);
  assert.equal(result.issues[0]?.code, "quantity_adjusted");
});

test("variant price and variant stock are resolved server-side", () => {
  const product = makeProduct("p1", {
    price: 100,
    options: [
      { id: "variant", name: "اللون", values: [{ id: "v1", label: "أحمر" }] },
    ],
    variants: [variant("v1", { price: 150, stock: 2 })],
  });

  const result = resolveCartLinesFromCatalog(
    [{ productId: "p1", variantId: "v1", quantity: 5 }],
    catalogOf([makeEntry(product)]),
  );

  assert.equal(result.items[0].unitPrice, 150);
  assert.equal(result.items[0].quantity, 2);
  assert.equal(result.issues[0]?.code, "quantity_adjusted");
});

test("missing and inactive products produce Arabic issues", () => {
  const inactive = makeProduct("p2");
  const result = resolveCartLinesFromCatalog(
    [
      { productId: "missing", variantId: null, quantity: 1 },
      { productId: "p2", variantId: null, quantity: 1 },
    ],
    catalogOf([makeEntry(inactive, { isActive: false })]),
  );

  assert.equal(result.items.length, 0);
  assert.deepEqual(
    result.issues.map((issue) => issue.code),
    ["product_missing", "product_inactive"],
  );
  assert.match(result.issues[0].message, /مش موجود في المتجر/);
  assert.match(result.issues[1].message, /مش متاح/);
});

test("products in a hidden category are not purchasable", () => {
  const product = makeProduct("p1", { stock: 10 });
  const result = resolveCartLinesFromCatalog(
    [{ productId: "p1", variantId: null, quantity: 1 }],
    catalogOf([makeEntry(product, { categoryInactive: true })]),
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.issues[0]?.code, "category_inactive");
  assert.match(result.issues[0]?.message ?? "", /الفئة دي مش معروضة/);
  assert.deepEqual(result.lines, [
    { productId: "p1", variantId: null, quantity: 1 },
  ]);
});

test("products with variants require a valid, active variant id", () => {
  const product = makeProduct("p1", {
    variants: [variant("v1")],
  });
  const result = resolveCartLinesFromCatalog(
    [
      { productId: "p1", variantId: null, quantity: 1 },
      { productId: "p1", variantId: "other-product-variant", quantity: 1 },
      { productId: "p1", variantId: "v2", quantity: 1 },
    ],
    catalogOf([
      makeEntry(product, {
        hasVariants: true,
        variantStatus: { v1: "active", v2: "inactive" },
      }),
    ]),
  );

  assert.equal(result.items.length, 0);
  assert.deepEqual(
    result.issues.map((issue) => issue.code),
    ["variant_required", "variant_invalid", "variant_inactive"],
  );
});

test("a variant id on a product without variants is rejected", () => {
  const result = resolveCartLinesFromCatalog(
    [{ productId: "p1", variantId: "v1", quantity: 1 }],
    catalogOf([makeEntry(makeProduct("p1"))]),
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.issues[0]?.code, "variant_invalid");
});

test("out-of-stock products and variants produce clear issues", () => {
  const simple = makeProduct("p1", { stock: 0 });
  const withVariant = makeProduct("p2", {
    variants: [variant("v1", { stock: 0 })],
  });

  const result = resolveCartLinesFromCatalog(
    [
      { productId: "p1", variantId: null, quantity: 1 },
      { productId: "p2", variantId: "v1", quantity: 1 },
    ],
    catalogOf([makeEntry(simple), makeEntry(withVariant)]),
  );

  assert.equal(result.items.length, 0);
  assert.deepEqual(
    result.issues.map((issue) => issue.code),
    ["out_of_stock", "variant_out_of_stock"],
  );
});

test("unavailable lines are kept in storage so they can recover later", () => {
  const product = makeProduct("p1", { stock: 0 });
  const result = resolveCartLinesFromCatalog(
    [{ productId: "p1", variantId: null, quantity: 4 }],
    catalogOf([makeEntry(product)]),
  );

  assert.deepEqual(result.lines, [
    { productId: "p1", variantId: null, quantity: 4 },
  ]);
});
