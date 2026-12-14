import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

type ProductGridProps = {
  products: Product[];
  ranked?: boolean;
  className?: string;
};

export function ProductGrid({
  products,
  ranked = false,
  className,
}: ProductGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 md:gap-x-6 lg:grid-cols-4",
        className,
      )}
    >
      {products.map((product, index) => (
        <ProductCard
          product={product}
          variant="elevated"
          rank={ranked ? index + 1 : undefined}
          key={product.id}
        />
      ))}
    </div>
  );
}
