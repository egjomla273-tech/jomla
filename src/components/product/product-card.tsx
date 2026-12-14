"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/product/price";
import { StockIndicator } from "@/components/product/stock-indicator";
import { useStore } from "@/lib/store";
import {
  discountLabel,
  getCategoryName,
  getProductHref,
  isInStock,
} from "@/lib/catalog";
import { cn, formatNumber, isExternalImageUrl } from "@/lib/utils";
import type { Product } from "@/types";

type ProductCardProps = {
  product: Product;
  rank?: number;
  variant?: "default" | "elevated";
  priority?: boolean;
  className?: string;
};

function getBadgeVariant(badge: string) {
  if (badge.includes("خصم")) return "default" as const;
  if (badge.includes("جديد") || badge.includes("وصل")) return "butter" as const;
  if (badge.includes("محدودة")) return "pink" as const;
  return "soft" as const;
}

export function ProductCard({
  product,
  rank,
  variant = "default",
  priority = false,
  className,
}: ProductCardProps) {
  const { isWishlisted, toggleWishlist, addToCart } = useStore();
  const wished = isWishlisted(product.id);
  const elevated = variant === "elevated";
  const available = isInStock(product);
  const href = getProductHref(product);
  const discount = discountLabel(product);
  const customBadge =
    product.badge && !product.badge.includes("خصم") ? product.badge : null;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col",
        elevated && "rounded-[1.75rem] bg-white p-2.5 shadow-card",
        className,
      )}
    >
      <div
        className={cn(
          "relative aspect-[4/5] overflow-hidden rounded-[1.35rem] bg-pink/35",
          elevated && "rounded-[1.25rem]",
        )}
      >
        <Image
          src={product.images[0]}
          alt={product.alt}
          fill
          priority={priority}
          unoptimized={isExternalImageUrl(product.images[0])}
          sizes="(max-width: 639px) 50vw, (max-width: 1023px) 45vw, 22vw"
          className="object-cover transition-transform duration-700 ease-silk group-hover:scale-[1.04]"
        />

        <Link
          href={href}
          className="absolute inset-0 z-[1]"
          aria-label={`عرض تفاصيل ${product.name}`}
        />

        <div
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-plum/15 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          aria-hidden="true"
        />

        {!available ? (
          <div
            className="absolute inset-0 z-[1] grid place-items-center bg-cream/55 backdrop-blur-[1px]"
            aria-hidden="true"
          >
            <span className="rounded-full bg-plum px-4 py-2 text-[0.7rem] font-semibold text-cream">
              خلصت الكمية
            </span>
          </div>
        ) : null}

        <div className="absolute inset-x-2.5 top-2.5 z-[2] flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-1.5">
            {rank ? (
              <span className="grid h-7 min-w-7 place-items-center whitespace-nowrap rounded-full bg-cream/95 px-2 text-[0.62rem] font-bold leading-none text-plum shadow-sm backdrop-blur">
                {formatNumber(rank)}
              </span>
            ) : null}
            {discount ? <Badge variant="default">{discount}</Badge> : null}
            {customBadge ? (
              <Badge variant={getBadgeVariant(customBadge)}>{customBadge}</Badge>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={
              wished
                ? `شيل ${product.name} من المفضلة`
                : `ضيفي ${product.name} للمفضلة`
            }
            aria-pressed={wished}
            className={cn(
              "grid size-8 place-items-center rounded-full border border-white/60 bg-white/85 text-plum shadow-sm backdrop-blur transition-colors hover:bg-white",
              wished && "bg-plum text-cream hover:bg-plum",
            )}
          >
            <Heart
              className={cn("size-3.5", wished && "fill-current")}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => addToCart(product)}
          disabled={!available}
          className={cn(
            "absolute inset-x-2.5 bottom-2.5 z-[2] flex h-9 items-center justify-center gap-1.5 rounded-full text-[0.72rem] font-semibold shadow-lift backdrop-blur transition-all duration-300 ease-silk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum",
            available
              ? "bg-white/92 text-plum hover:bg-white md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100"
              : "pointer-events-none bg-cream/90 text-muted opacity-0",
          )}
        >
          <Plus className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
          أضيفي للسلة
        </button>
      </div>

      <div className={cn("flex flex-1 flex-col pt-3.5", elevated && "px-1.5 pb-1")}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[0.68rem] font-medium text-muted">
            {getCategoryName(product.categoryId)}
          </p>
          {product.rating ? (
            <span className="flex items-center gap-1 text-[0.65rem] text-muted">
              <Star
                className="size-2.5 fill-butter-deep text-butter-deep"
                aria-hidden="true"
              />
              <span>{formatNumber(product.rating)}</span>
              {product.reviewCount ? (
                <span className="text-muted">
                  ({formatNumber(product.reviewCount)})
                </span>
              ) : null}
            </span>
          ) : null}
        </div>

        <h3 className="mt-1 line-clamp-2 text-[0.93rem] font-medium leading-relaxed text-plum">
          <Link
            href={href}
            className="transition-colors hover:text-plum/75"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1.5">
          <Price price={product.price} oldPrice={product.oldPrice} size="sm" />
          <StockIndicator product={product} className="pb-0.5" />
        </div>
      </div>
    </article>
  );
}
