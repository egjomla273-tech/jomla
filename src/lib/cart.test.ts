import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CART_MAX_ID_LENGTH,
  CART_MAX_LINE_QUANTITY,
  CART_MAX_LINES,
  calculateCartTotals,
  cartLinesEqual,
  chunkArray,
  parseCartLines,
  parseStoredCart,
} from "@/lib/cart";
import type { CartItem, Product } from "@/types";

test("corrupted or non-array storage is ignored safely", () => {
  assert.deepEqual(parseStoredCart(null), []);
  assert.deepEqual(parseStoredCart(""), []);
  assert.deepEqual(parseStoredCart("{not json"), []);
  assert.deepEqual(parseStoredCart('{"cart":[]}'), []);
  assert.deepEqual(parseStoredCart("[null, 3, \"x\"]"), []);
});

test("old-format entries keep ids and quantity and drop extra fields", () => {
  const raw = JSON.stringify([
    {
      productId: "p1",
      variantId: null,
      quantity: 2,
      product: { name: "old shape", price: 1 },
      unitPrice: 999,
    },
    { productId: "p2" },
  ]);

  assert.deepEqual(parseStoredCart(raw), [
    { productId: "p1", variantId: null, quantity: 2 },
    { productId: "p2", variantId: null, quantity: 1 },
  ]);
});

test("same product and variant merges into one line, different variants stay separate", () => {
  const lines = parseCartLines([
    { productId: "p1", variantId: "v1", quantity: 2 },
    { productId: "p1", variantId: "v1", quantity: 3 },
    { productId: "p1", variantId: "v2", quantity: 1 },
  ]);

  assert.deepEqual(lines, [
    { productId: "p1", variantId: "v1", quantity: 5 },
    { productId: "p1", variantId: "v2", quantity: 1 },
  ]);
});

test("quantities are positive integers capped by the storage limit", () => {
  const lines = parseCartLines([
    { productId: "p1", quantity: 0 },
    { productId: "p2", quantity: -4 },
    { productId: "p3", quantity: Number.NaN },
    { productId: "p4", quantity: 2.9 },
    { productId: "p5", quantity: "3" },
    { productId: "p6", quantity: 100_000 },
  ]);

  assert.deepEqual(lines, [
    { productId: "p4", variantId: null, quantity: 2 },
    { productId: "p5", variantId: null, quantity: 3 },
    { productId: "p6", variantId: null, quantity: CART_MAX_LINE_QUANTITY },
  ]);
});

test("invalid ids and empty product ids are dropped", () => {
  const lines = parseCartLines([
    { productId: "  ", quantity: 1 },
    { productId: 42, quantity: 1 },
    { variantId: "v1", quantity: 1 },
    { productId: " ok ", variantId: 7, quantity: 1 },
  ]);

  assert.deepEqual(lines, [
    { productId: "ok", variantId: null, quantity: 1 },
  ]);
});

test("unbounded id values are rejected before reaching D1", () => {
  const lines = parseCartLines([
    { productId: "p".repeat(CART_MAX_ID_LENGTH + 1), quantity: 1 },
    { productId: "p".repeat(CART_MAX_ID_LENGTH), quantity: 1 },
    { productId: "p1", variantId: "v".repeat(CART_MAX_ID_LENGTH + 1), quantity: 1 },
  ]);

  assert.deepEqual(lines, [
    { productId: "p".repeat(CART_MAX_ID_LENGTH), variantId: null, quantity: 1 },
    { productId: "p1", variantId: null, quantity: 1 },
  ]);
});

test("duplicates still merge after the line cap is reached", () => {
  const lines = parseCartLines(
    [
      { productId: "p1", quantity: 1 },
      { productId: "p2", quantity: 1 },
      { productId: "p3", quantity: 1 },
      { productId: "p1", quantity: 4 },
    ],
    { maxLines: 2 },
  );

  assert.deepEqual(lines, [
    { productId: "p1", variantId: null, quantity: 5 },
    { productId: "p2", variantId: null, quantity: 1 },
  ]);
});

test("line count is capped", () => {
  const input = Array.from({ length: 10 }, (_, index) => ({
    productId: `p${index}`,
    quantity: 1,
  }));

  assert.equal(parseCartLines(input, { maxLines: 3 }).length, 3);
});

test("cartLinesEqual compares identity and quantities", () => {
  const a = [{ productId: "p1", variantId: null, quantity: 1 }];
  const b = [{ productId: "p1", variantId: null, quantity: 1 }];
  const c = [{ productId: "p1", variantId: null, quantity: 2 }];

  assert.equal(cartLinesEqual(a, b), true);
  assert.equal(cartLinesEqual(a, c), false);
  assert.equal(cartLinesEqual(a, []), false);
});

test("chunkArray keeps each D1 batch at or below the bound-parameter limit", () => {
  const ids = Array.from({ length: CART_MAX_LINES }, (_, index) => `p${index}`);
  const batches = chunkArray(ids, 90);

  assert.equal(batches.length, 2);
  assert.equal(batches[0].length, 90);
  assert.equal(batches[1].length, CART_MAX_LINES - 90);
  assert.equal(
    batches.reduce((count, batch) => count + batch.length, 0),
    CART_MAX_LINES,
  );
  assert.ok(batches.every((batch) => batch.length <= 100));
});

test("chunkArray never produces empty or oversized batches for edge sizes", () => {
  assert.deepEqual(chunkArray([], 90), []);
  assert.deepEqual(chunkArray(["a"], 90), [["a"]]);
  assert.deepEqual(chunkArray(["a", "b", "c"], 2), [["a", "b"], ["c"]]);
  assert.deepEqual(chunkArray(["a", "b"], 0), [["a"], ["b"]]);
});

function cartItem(
  id: string,
  unitPrice: number,
  quantity: number,
  oldPrice?: number,
): CartItem {
  const product = {
    id,
    slug: id,
    name: id,
    categoryId: "c",
    price: unitPrice,
    oldPrice,
    images: ["/x.jpg"],
    alt: id,
    description: "",
    details: [],
    stock: 100,
  } satisfies Product;

  return {
    key: id,
    product,
    variant: null,
    variantLabel: null,
    quantity,
    unitPrice,
    lineTotal: unitPrice * quantity,
    maxStock: 100,
  };
}

test("sale prices produce a positive discount and the correct total", () => {
  const totals = calculateCartTotals([
    cartItem("p1", 80, 2, 100),
    cartItem("p2", 25, 3),
  ]);

  assert.equal(totals.lineCount, 2);
  assert.equal(totals.itemCount, 5);
  assert.equal(totals.subtotal, 275);
  assert.equal(totals.discount, 40);
  assert.equal(totals.discountedSubtotal, 235);
  assert.equal(totals.total, 235);
});

test("invalid compare-at prices never create negative discounts", () => {
  const totals = calculateCartTotals([cartItem("p1", 100, 2, 60)]);

  assert.equal(totals.subtotal, 200);
  assert.equal(totals.discount, 0);
  assert.equal(totals.discountedSubtotal, 200);
  assert.equal(totals.total, 200);
});

test("money math rounds to piastres instead of carrying float drift", () => {
  const item = cartItem("p1", 199.99, 3);
  item.lineTotal = 599.97;
  const totals = calculateCartTotals([item]);

  assert.equal(item.lineTotal, 599.97);
  assert.equal(totals.subtotal, 599.97);
  assert.equal(totals.total, 599.97);
});

test("empty carts total to zero and offer no shipping charge", () => {
  const totals = calculateCartTotals([]);

  assert.equal(totals.itemCount, 0);
  assert.equal(totals.lineCount, 0);
  assert.equal(totals.subtotal, 0);
  assert.equal(totals.total, 0);
  assert.equal(totals.shipping, 0);
});
