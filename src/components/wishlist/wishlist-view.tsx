"use client";

import { ArrowLeft, Heart, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/store/empty-state";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { formatNumber } from "@/lib/utils";

export function WishlistView() {
  const {
    hydrated,
    wishlistItems,
    catalogLoading,
    clearWishlist,
    addToCart,
    notify,
  } = useStore();

  if (!hydrated || (catalogLoading && wishlistItems.length === 0)) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[4/5] animate-pulse rounded-[1.35rem] bg-white/60"
          />
        ))}
      </div>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="مفضلتك فاضية"
        description="دوسي على القلب في أي قطعة تعجبك، وهتلاقيها محفوظة هنا مستنياك."
        action={{ label: "اكتشفي القطع", href: "/shop" }}
        secondaryAction={{ label: "شوفي الجديد", href: "/shop?sort=newest" }}
      />
    );
  }

  function handleAddAll() {
    let added = 0;
    wishlistItems.forEach((product) => {
      if (addToCart(product, { silent: true })) added += 1;
    });

    notify(
      added > 0
        ? `${formatNumber(added)} قطعة اتضافت للسلة`
        : "معرفناش نضيف القطع — اتأكدي من التوفر",
      added > 0 ? "success" : "error",
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <span className="font-semibold text-plum">
            {formatNumber(wishlistItems.length)}
          </span>{" "}
          قطعة محفوظة
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={handleAddAll}>
            <Sparkles aria-hidden="true" />
            ضيفي الكل للسلة
          </Button>
          <button
            type="button"
            onClick={clearWishlist}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.7rem] font-medium text-muted transition-colors hover:text-plum"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            فضّي المفضلة
          </button>
        </div>
      </div>

      <ProductGrid
        products={wishlistItems}
        className="md:grid-cols-3 lg:grid-cols-4"
      />

      <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[1.75rem] bg-pink/40 px-6 py-6 sm:flex-row">
        <p className="text-center text-sm text-plum sm:text-start">
          قطع تانية ممكن تعجبك — شوفي اللي وصل جديد.
        </p>
        <Button asChild variant="white" size="sm">
          <Link href="/shop?sort=newest">
            شوفي الجديد
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
