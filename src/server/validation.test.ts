import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { categoryInputSchema, productInputSchema } from "./validation";

const validProduct = {
  name: "باليت ظلال",
  slug: "soft-shadow-palette",
  categoryId: "category-1",
  description: "وصف كافٍ وواضح للمنتج في المتجر.",
  details: ["تفصيل أول"],
  price: 199.5,
  compareAtPrice: 250,
  sku: "SKU-1",
  stockQuantity: 4,
  isActive: true,
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: false,
  badge: "",
  tags: ["ميك أب"],
  images: [{ url: "/api/images/products/a.png", storageKey: "products/a.png", alt: "أ" }],
  variants: [
    { name: "اللون", value: "وردي", sku: "", price: null, stock: 2, isActive: true },
  ],
};

describe("productInputSchema", () => {
  test("accepts a complete valid payload", () => {
    const parsed = productInputSchema.safeParse(validProduct);
    assert.equal(parsed.success, true);
  });

  test("rejects unsafe image URLs", () => {
    for (const url of [
      "javascript:alert(1)",
      "data:image/png;base64,AAAA",
      "ftp://example.com/a.png",
      "https://exa mple.com/a.png",
    ]) {
      const parsed = productInputSchema.safeParse({
        ...validProduct,
        images: [{ url, storageKey: "", alt: "" }],
      });
      assert.equal(parsed.success, false, `expected rejection for ${url}`);
    }
  });

  test("rejects invalid slugs and negative stock", () => {
    assert.equal(
      productInputSchema.safeParse({ ...validProduct, slug: "Upper Case" }).success,
      false,
    );
    assert.equal(
      productInputSchema.safeParse({ ...validProduct, stockQuantity: -1 }).success,
      false,
    );
    assert.equal(
      productInputSchema.safeParse({ ...validProduct, stockQuantity: 1.5 }).success,
      false,
    );
  });

  test("requires variant name and value", () => {
    const parsed = productInputSchema.safeParse({
      ...validProduct,
      variants: [{ name: " ", value: "", stock: 1 }],
    });
    assert.equal(parsed.success, false);
  });

  test("rejects negative prices and ratings above five", () => {
    assert.equal(
      productInputSchema.safeParse({ ...validProduct, price: -1 }).success,
      false,
    );
    assert.equal(
      productInputSchema.safeParse({ ...validProduct, rating: 5.5 }).success,
      false,
    );
  });
});

describe("categoryInputSchema", () => {
  const validCategory = {
    name: "ميك أب",
    slug: "makeup",
    description: "منتجات ميك أب",
    image: "/api/images/products/category.png",
    imageAlt: "صورة ميك أب",
    imageStorageKey: "products/category.png",
    isActive: true,
    sortOrder: 1,
  };

  test("accepts a complete valid category payload", () => {
    assert.equal(categoryInputSchema.safeParse(validCategory).success, true);
  });

  test("rejects invalid slugs, unsafe image URLs and negative sort order", () => {
    for (const payload of [
      { ...validCategory, slug: "Arabic Slug" },
      { ...validCategory, image: "javascript:alert(1)" },
      { ...validCategory, image: "data:image/png;base64,AAAA" },
      { ...validCategory, sortOrder: -1 },
      { ...validCategory, name: " " },
    ]) {
      assert.equal(categoryInputSchema.safeParse(payload).success, false);
    }
  });
});
