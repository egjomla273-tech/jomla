"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { QuantitySelector } from "@/components/product/quantity-selector";
import { Price } from "@/components/product/price";
import { useStore } from "@/lib/store";
import { getProductHref } from "@/lib/catalog";
import { cn, formatNumber, formatPrice, isExternalImageUrl } from "@/lib/utils";
import type { CartItem, Product, ProductVariant } from "@/types";

type CartLineItemProps = {
  item: CartItem;
  compact?: boolean;
  onNavigate?: () => void;
  className?: string;
};

function safeGetProductImage(product: Product | null | undefined): string {
  if (!product?.images?.[0]) return "/images/product-placeholder.jpg";
  return product.images[0];
}

function safeGetProductName(product: Product | null | undefined): string {
  if (!product?.name) return "منتج مش معروف";
  return product.name;
}

function safeGetVariantLabel(
  variant: ProductVariant | null | undefined,
  product: Product | null | undefined,
): string | null {
  if (!variant) return null;
  if (variant.label) return variant.label;
  if (product?.options?.length) {
    const optionNames = product.options
      .map((option) => {
        const valueId = variant.options[option.id];
        const value = option.values.find((v) => v.id === valueId);
        return value ? `${option.name}: ${value.label}` : null;
      })
      .filter(Boolean);
    if (optionNames.length > 0) return optionNames.join(" · ");
  }
  return null;
}

export function CartLineItem({
  item,
  compact = false,
  onNavigate,
  className,
}: CartLineItemProps) {
  const { updateQuantity, removeItem } = useStore();
  const reduceMotion = useReducedMotion();
  const product = item.product;
  const variant = item.variant;
  const variantLabel = safeGetVariantLabel(variant, product);
  const href = product ? getProductHref(product) : "/shop";

  return (
    <motion.article
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 18 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "flex gap-3 rounded-2xl bg-white/70 p-2.5",
        compact ? "sm:gap-3" : "sm:gap-4 sm:p-3",
        className,
      )}
    >
      <Link
        href={href}
        onClick={onNavigate}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl bg-pink/50",
          compact ? "size-20" : "size-24 sm:size-28",
        )}
      >
        <Image
          src={safeGetProductImage(product)}
          alt={safeGetProductName(product)}
          fill
          sizes="112px"
          unoptimized={isExternalImageUrl(safeGetProductImage(product))}
          className="object-cover"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium text-plum">
              <Link href={href} onClick={onNavigate}>
                {safeGetProductName(product)}
              </Link>
            </h3>
            {variantLabel ? (
              <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
                {variantLabel}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() =>
              removeItem(product?.id ?? "", variant?.id ?? null)
            }
            aria-label={`شيل المنتج من السلة`}
            className="grid size-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-pink/60 hover:text-plum"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          <QuantitySelector
            value={item.quantity}
            max={item.maxStock}
            size="sm"
            onChange={(quantity) =>
              updateQuantity(
                product?.id ?? "",
                variant?.id ?? null,
                quantity,
              )
            }
            label={`كمية ${safeGetProductName(product)}`}
          />
          <div className="text-end">
            <p className="text-[0.62rem] text-muted">سعر القطعة</p>
            <Price
              price={item.unitPrice}
              oldPrice={product?.oldPrice}
              size="sm"
              showDiscount={false}
            />
            <p className="mt-0.5 text-[0.62rem] text-muted">
              {formatNumber(item.quantity)} × {formatPrice(item.unitPrice)}
            </p>
            <p className="mt-1 text-xs font-semibold text-plum">
              الإجمالي {formatPrice(item.lineTotal)}
            </p>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

type CartLinesProps = {
  items: CartItem[];
  compact?: boolean;
  onNavigate?: () => void;
  className?: string;
};

export function CartLines({
  items,
  compact,
  onNavigate,
  className,
}: CartLinesProps) {
  return (
    <div className={cn("space-y-2.5", className)}>
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <CartLineItem
            key={item.key}
            item={item}
            compact={compact}
            onNavigate={onNavigate}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
