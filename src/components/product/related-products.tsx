import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import type { Product } from "@/types";

type RelatedProductsProps = {
  product: Product;
  products: Product[];
};

export function RelatedProducts({ product, products }: RelatedProductsProps) {
  if (!products.length) return null;

  const category =
    product.categoryName && product.categoryHref
      ? { name: product.categoryName, href: product.categoryHref }
      : null;

  return (
    <section
      aria-labelledby="related-products-title"
      className="mt-16 border-t border-line pt-10 md:mt-24 md:pt-12"
    >
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="type-eyebrow mb-2 flex items-center gap-2.5">
            <span className="h-px w-6 bg-plum/25" aria-hidden="true" />
            ممكن يعجبك كمان
          </p>
          <h2
            id="related-products-title"
            className="text-2xl font-semibold text-plum sm:text-3xl"
          >
            قطع تكمل إطلالتك
          </h2>
        </div>

        {category ? (
          <Link
            href={category.href}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-plum/70 transition-colors hover:text-plum"
          >
            كل {category.name}
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <ProductGrid
        products={products}
        className="md:grid-cols-3 lg:grid-cols-4"
      />
    </section>
  );
}
