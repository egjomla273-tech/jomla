import { buildCartItem, cartItemKey } from "@/lib/catalog";
import type {
  CartIssue,
  CartItem,
  CartLine,
  CartResolution,
  Product,
} from "@/types";

export type CartVariantStatus = "active" | "inactive";

export type CartCatalogEntry = {
  product: Product;
  isActive: boolean;
  /**
   * True when the product's category is hidden from the storefront. The
   * product is still resolvable so the cart can show a meaningful issue
   * instead of silently treating it as deleted.
   */
  categoryInactive?: boolean;
  /** True when the product has variant rows in D1, even if all are inactive. */
  hasVariants: boolean;
  variantStatus: ReadonlyMap<string, CartVariantStatus>;
};

export type CartCatalog = ReadonlyMap<string, CartCatalogEntry>;

function issue(
  line: CartLine,
  productName: string | null,
  code: CartIssue["code"],
  message: string,
): CartIssue {
  return {
    key: cartItemKey(line.productId, line.variantId),
    productId: line.productId,
    variantId: line.variantId,
    productName,
    code,
    message,
  };
}

/**
 * Resolves stored cart lines against catalog data that was loaded server-side.
 * The client only ever supplies ids and quantities; names, prices and stock
 * always come from `catalog`.
 */
export function resolveCartLinesFromCatalog(
  lines: CartLine[],
  catalog: CartCatalog,
): CartResolution {
  const items: CartItem[] = [];
  const issues: CartIssue[] = [];
  const resolvedLines: CartLine[] = [];

  for (const originalLine of lines) {
    const line = { ...originalLine };
    const entry = catalog.get(line.productId);

    if (!entry) {
      issues.push(
        issue(
          line,
          null,
          "product_missing",
          "المنتج ده مش موجود في المتجر خلاص. تقدري تحذفيه من السلة.",
        ),
      );
      resolvedLines.push(line);
      continue;
    }

    const product = entry.product;

    if (!entry.isActive) {
      issues.push(
        issue(
          line,
          product.name,
          "product_inactive",
          "المنتج ده مش متاح للبيع دلوقتي. تقدري تحذفيه من السلة.",
        ),
      );
      resolvedLines.push(line);
      continue;
    }

    if (entry.categoryInactive) {
      issues.push(
        issue(
          line,
          product.name,
          "category_inactive",
          "الفئة دي مش معروضة في المتجر دلوقتي، عشان كده مش ممكن تشتري المنتج. تقدري تحذفيه من السلة.",
        ),
      );
      resolvedLines.push(line);
      continue;
    }

    let variant = null;

    if (entry.hasVariants) {
      if (!line.variantId) {
        issues.push(
          issue(
            line,
            product.name,
            "variant_required",
            "المنتج ده محتاج تختاري واحد من الخيارات قبل ما تضيفيه للسلة.",
          ),
        );
        resolvedLines.push(line);
        continue;
      }

      const status = entry.variantStatus.get(line.variantId);

      if (!status) {
        issues.push(
          issue(
            line,
            product.name,
            "variant_invalid",
            "الخيار ده مش متاح للمنتج ده. احذفي السطر وضيفي المنتج من جديد.",
          ),
        );
        resolvedLines.push(line);
        continue;
      }

      if (status === "inactive") {
        issues.push(
          issue(
            line,
            product.name,
            "variant_inactive",
            "الخيار ده مش متاح دلوقتي. تقدري تحذفيه من السلة.",
          ),
        );
        resolvedLines.push(line);
        continue;
      }

      variant =
        product.variants?.find((item) => item.id === line.variantId) ?? null;

      if (!variant) {
        issues.push(
          issue(
            line,
            product.name,
            "variant_invalid",
            "الخيار ده مش متاح للمنتج ده. احذفي السطر وضيفي المنتج من جديد.",
          ),
        );
        resolvedLines.push(line);
        continue;
      }
    } else if (line.variantId) {
      issues.push(
        issue(
          line,
          product.name,
          "variant_invalid",
          "المنتج ده مش فيه الخيار المطلوب. تقدري تحذفيه من السلة.",
        ),
      );
      resolvedLines.push(line);
      continue;
    }

    const maxStock = variant ? variant.stock : product.stock;

    if (maxStock <= 0) {
      issues.push(
        issue(
          line,
          product.name,
          variant ? "variant_out_of_stock" : "out_of_stock",
          variant
            ? "الخيار ده خلص من المخزون دلوقتي."
            : "المنتج ده خلص من المخزون دلوقتي.",
        ),
      );
      resolvedLines.push(line);
      continue;
    }

    if (line.quantity > maxStock) {
      issues.push(
        issue(
          line,
          product.name,
          "quantity_adjusted",
          `عدّلنا الكمية لـ ${maxStock} بس حسب المتاح في المخزون.`,
        ),
      );
      line.quantity = maxStock;
    }

    items.push(buildCartItem(product, variant, line.quantity));
    resolvedLines.push(line);
  }

  return { items, issues, lines: resolvedLines };
}
