import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

type ProductRailProps = {
  products: Product[];
  className?: string;
};

export function ProductRail({ products, className }: ProductRailProps) {
  return (
    <div
      className={cn(
        "scroll-ps-5 -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-2 pt-1 scrollbar-none sm:scroll-ps-8 sm:-mx-8 sm:gap-5 sm:px-8 md:mx-0 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-10 md:overflow-visible md:px-0 lg:grid-cols-4",
        className,
      )}
    >
      {products.map((product) => (
        <div
          key={product.id}
          className="w-[70vw] shrink-0 snap-start sm:w-[44vw] md:w-auto"
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}
