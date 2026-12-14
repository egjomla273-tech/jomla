import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const arabicNumberFormatter = new Intl.NumberFormat("ar-EG", {
  maximumFractionDigits: 2,
});

export const CURRENCY_LABEL = "ج.م";

export function formatNumber(value: number) {
  return arabicNumberFormatter.format(value);
}

export function formatPrice(value: number) {
  return `${arabicNumberFormatter.format(value)} ${CURRENCY_LABEL}`;
}

export function toArabicRank(value: number) {
  return arabicNumberFormatter.format(value).padStart(2, "٠");
}

/** Converts a user-entered EGP amount to integer piastres. */
export function toPiastres(value: number) {
  return Math.round(value * 100);
}

/** Converts integer piastres from the database to EGP for display. */
export function fromPiastres(value: number) {
  return Math.round(value) / 100;
}

/**
 * Rounds a money value to the piastre precision used by the storefront.
 * Cart math is performed on EGP numbers, so rounding each monetary step avoids
 * floating-point drift (for example `199.99 * 3`).
 */
export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatPiastres(value: number) {
  return formatPrice(fromPiastres(value));
}

/**
 * Uploaded images are served from `/api/images` (local path) or from an R2
 * public domain (absolute URL). Absolute URLs may point at hosts that are not
 * listed in `next.config.ts`, so they bypass the image optimizer instead of
 * failing to render.
 */
export function isExternalImageUrl(src: string | undefined | null) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}
