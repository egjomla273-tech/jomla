"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

type WishlistButtonProps = {
  product: Product;
  variant?: "icon" | "labelled";
  className?: string;
};

export function WishlistButton({
  product,
  variant = "icon",
  className,
}: WishlistButtonProps) {
  const { isWishlisted, toggleWishlist } = useStore();
  const wished = isWishlisted(product.id);

  const label = wished
    ? `شيل ${product.name} من المفضلة`
    : `ضيفي ${product.name} للمفضلة`;

  if (variant === "labelled") {
    return (
      <button
        type="button"
        onClick={() => toggleWishlist(product)}
        aria-label={label}
        aria-pressed={wished}
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors duration-300",
          wished
            ? "border-plum/25 bg-pink text-plum"
            : "border-line bg-white text-plum hover:border-plum/25",
          className,
        )}
      >
        <Heart
          className={cn("size-4", wished && "fill-current")}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        {wished ? "في المفضلة" : "المفضلة"}
      </button>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.82 }}
      onClick={() => toggleWishlist(product)}
      aria-label={label}
      aria-pressed={wished}
      className={cn(
        "grid size-9 place-items-center rounded-full border border-white/60 bg-white/85 text-plum shadow-sm backdrop-blur transition-colors hover:bg-white",
        wished && "bg-plum text-cream hover:bg-plum",
        className,
      )}
    >
      <Heart
        className={cn("size-4", wished && "fill-current")}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </motion.button>
  );
}
