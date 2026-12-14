import type { CartItem, CartLine } from "@/types";
import { roundMoney } from "@/lib/utils";

export const CART_STORAGE_KEY = "jomla.cart.v1";
export const CART_MAX_LINES = 100;
/** Defensive storage bound; the real cap is the product/variant stock in D1. */
export const CART_MAX_LINE_QUANTITY = 10_000;
/** Product and variant ids are UUIDs or slugs, never unbounded user text. */
export const CART_MAX_ID_LENGTH = 128;

export type ParseCartLinesOptions = {
  maxLines?: number;
  maxQuantity?: number;
};

function normalizeId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  if (id.length === 0 || id.length > CART_MAX_ID_LENGTH) return null;
  return id;
}

function normalizeQuantity(
  value: unknown,
  maxQuantity: number,
): number | null {
  if (value === undefined || value === null || value === "") return 1;

  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(numeric)) return null;

  const integer = Math.floor(numeric);
  if (integer < 1) return null;

  return Math.min(integer, maxQuantity);
}

/**
 * Accepts untrusted cart data (localStorage, old formats, forged requests) and
 * returns safe lines with only productId, variantId and quantity.
 */
export function parseCartLines(
  input: unknown,
  options: ParseCartLinesOptions = {},
): CartLine[] {
  if (!Array.isArray(input)) return [];

  const maxLines = Math.max(1, options.maxLines ?? CART_MAX_LINES);
  const maxQuantity = Math.max(
    1,
    options.maxQuantity ?? CART_MAX_LINE_QUANTITY,
  );
  const seen = new Map<string, CartLine>();

  for (const entry of input) {
    if (!entry || typeof entry !== "object") continue;

    const record = entry as Record<string, unknown>;
    const productId = normalizeId(record.productId);
    if (!productId) continue;

    const variantId = normalizeId(record.variantId);
    const quantity = normalizeQuantity(record.quantity, maxQuantity);
    if (quantity === null) continue;

    const key = `${productId}::${variantId ?? "default"}`;
    const existing = seen.get(key);

    if (existing) {
      existing.quantity = Math.min(
        existing.quantity + quantity,
        maxQuantity,
      );
    } else if (seen.size < maxLines) {
      seen.set(key, { productId, variantId, quantity });
    }
  }

  return Array.from(seen.values());
}

/** Safely reads the persisted cart, tolerating corrupted or old-format JSON. */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];

  try {
    return parseCartLines(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function cartLinesEqual(a: CartLine[], b: CartLine[]) {
  if (a.length !== b.length) return false;

  return a.every(
    (line, index) =>
      line.productId === b[index].productId &&
      line.variantId === b[index].variantId &&
      line.quantity === b[index].quantity,
  );
}

/** Splits values into batches that stay under D1's 100 bound-parameter limit. */
export function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const batchSize = Math.max(1, Math.floor(size));
  const batches: T[][] = [];

  for (let index = 0; index < items.length; index += batchSize) {
    batches.push(items.slice(index, index + batchSize));
  }

  return batches;
}

export type CartTotals = {
  itemCount: number;
  lineCount: number;
  subtotal: number;
  discount: number;
  discountedSubtotal: number;
  shipping: number;
  total: number;
  freeShippingRemaining: number;
  freeShipping: boolean;
  freeShippingThreshold: number;
};

export type CartTotalsOptions = {
  shippingFee?: number;
  freeShippingThreshold?: number;
  /** True while a governorate-specific quote is being resolved. */
  shippingPending?: boolean;
};

export function calculateCartTotals(
  items: CartItem[],
  options: CartTotalsOptions = {},
): CartTotals {
  const lineCount = items.length;
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);

  // Compare-at prices are only a discount when they are strictly higher than
  // the authoritative unit price. Invalid legacy data then behaves as no sale.
  const originalLineTotal = (item: CartItem) => {
    const oldPrice = item.product.oldPrice;
    const original =
      oldPrice && oldPrice > item.unitPrice ? oldPrice : item.unitPrice;
    return roundMoney(original * item.quantity);
  };

  const subtotal = roundMoney(
    items.reduce((total, item) => total + originalLineTotal(item), 0),
  );

  const discountedSubtotal = roundMoney(
    items.reduce(
      (total, item) => total + roundMoney(item.unitPrice * item.quantity),
      0,
    ),
  );

  const discount = roundMoney(Math.max(0, subtotal - discountedSubtotal));
  const threshold = Math.max(0, options.freeShippingThreshold ?? 0);
  const freeShipping = threshold > 0 && discountedSubtotal >= threshold;

  const shipping =
    lineCount === 0 || freeShipping || options.shippingPending
      ? 0
      : roundMoney(Math.max(0, options.shippingFee ?? 0));

  return {
    itemCount,
    lineCount,
    subtotal,
    discount,
    discountedSubtotal,
    shipping,
    total: roundMoney(discountedSubtotal + shipping),
    freeShippingRemaining: roundMoney(Math.max(0, threshold - discountedSubtotal)),
    freeShipping,
    freeShippingThreshold: threshold,
  };
}


export function isValidQuantity(quantity: number, maxStock: number) {
  return (
    Number.isFinite(quantity) &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= maxStock
  );
}
