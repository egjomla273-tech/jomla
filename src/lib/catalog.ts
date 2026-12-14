import { formatNumber, roundMoney } from "@/lib/utils";
import type {
  CartItem,
  Category,
  Product,
  ProductVariant,
} from "@/types";
import { products, categories } from "@/data/catalog";

const arabicDiacritics = /[\u064B-\u0652\u0670\u0640]/g;

export function normalizeArabic(value: string) {
  return value
    .replace(arabicDiacritics, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)),
    )
    .toLowerCase()
    .trim();
}

export function categoryHref(category: Pick<Category, "slug">) {
  return `/categories/${category.slug}`;
}

export function getCategoryById(id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export function getCategoryName(
  categoryId: string,
  categories: Category[] = [],
) {
  return (
    categories.find((category) => category.id === categoryId)?.name ??
    getCategoryById(categoryId)?.name ??
    ""
  );
}

export function getProductHref(product: Pick<Product, "slug">) {
  return `/products/${product.slug}`;
}

export function getProductStock(product: Product) {
  if (product.variants?.length) {
    return product.variants.reduce((total, variant) => total + variant.stock, 0);
  }

  return product.stock;
}

export function isInStock(product: Product) {
  return getProductStock(product) > 0;
}

export function isLowStock(product: Product) {
  const stock = getProductStock(product);
  return stock > 0 && stock <= 6;
}

export function getVariantStock(
  product: Product,
  variant: ProductVariant | null,
) {
  if (!variant) return getProductStock(product);
  return variant.stock;
}

export function getDefaultSelection(product: Product) {
  const selection: Record<string, string> = {};

  product.options?.forEach((option) => {
    const availableValue = option.values.find((value) =>
      product.variants?.some(
        (variant) =>
          variant.stock > 0 &&
          variant.options[option.id] === value.id,
      ),
    );

    if (availableValue) {
      selection[option.id] = availableValue.id;
    }
  });

  return selection;
}

export function isSelectionComplete(
  product: Product,
  selection: Record<string, string>,
) {
  if (!product.options?.length) return true;
  return product.options.every((option) => Boolean(selection[option.id]));
}

export function findVariant(
  product: Product,
  selection: Record<string, string>,
): ProductVariant | null {
  if (!product.variants?.length) return null;
  if (!isSelectionComplete(product, selection)) return null;

  return (
    product.variants.find((variant) =>
      product.options?.every(
        (option) => variant.options[option.id] === selection[option.id],
      ),
    ) ?? null
  );
}

export function getFirstAvailableVariant(product: Product) {
  return product.variants?.find((variant) => variant.stock > 0) ?? null;
}

export function describeVariant(
  product: Product,
  variant: ProductVariant | null,
) {
  if (!variant || !product.options?.length) return null;

  return product.options
    .map((option) => {
      const valueId = variant.options[option.id];
      const value = option.values.find((item) => item.id === valueId);
      return value ? `${option.name}: ${value.label}` : null;
    })
    .filter(Boolean)
    .join(" · ");
}

export function discountPercent(product: Product) {
  if (!product.oldPrice || product.oldPrice <= product.price) return null;
  return Math.round(
    ((product.oldPrice - product.price) / product.oldPrice) * 100,
  );
}

export function discountLabel(product: Product) {
  const percent = discountPercent(product);
  return percent ? `خصم ${formatNumber(percent)}٪` : null;
}

export function searchProducts(query: string, source: Product[] = []) {
  const term = normalizeArabic(query);
  if (!term) return [];

  const words = term.split(/\s+/).filter(Boolean);

  return source.filter((product) => {
    const haystack = normalizeArabic(
      [
        product.name,
        product.description,
        product.categoryName ?? "",
        ...(product.tags ?? []),
        ...(product.options?.flatMap((option) => [
          option.name,
          ...option.values.map((value) => value.label),
        ]) ?? []),
      ].join(" "),
    );

    return words.every((word) => haystack.includes(word));
  });
}

export function getCartItemDisplay(product: Product) {
  return {
    name: product.name,
    image: product.images[0],
    alt: product.alt,
  };
}

export function cartItemKey(productId: string, variantId: string | null) {
  return `${productId}::${variantId ?? "default"}`;
}

export function buildCartItem(
  product: Product,
  variant: ProductVariant | null,
  quantity: number,
): CartItem {
  const unitPrice = variant?.price ?? product.price;

  return {
    key: cartItemKey(product.id, variant?.id ?? null),
    product,
    variant,
    variantLabel: describeVariant(product, variant),
    quantity,
    unitPrice,
    lineTotal: roundMoney(unitPrice * quantity),
    maxStock: getVariantStock(product, variant),
  };
}

export function getPriceRange(source: Product[] = []) {
  if (!source.length) return { min: 0, max: 0 };
  const prices = source.map((product) => product.price);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

export function getProductById(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
