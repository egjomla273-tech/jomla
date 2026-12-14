"use client";

import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SearchDialog } from "@/components/layout/search-dialog";
import { Container } from "@/components/ui/container";
import { primaryNav } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { formatNumber } from "@/lib/utils";

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <span className="absolute -end-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-plum px-1 text-[0.58rem] font-bold leading-4 text-cream ring-2 ring-cream">
      {formatNumber(count)}
    </span>
  );
}

export function SiteHeader() {
  const {
    wishlist,
    cartCount,
    openCart,
    catalogProducts,
    catalogCategories,
  } = useStore();

  const suggestions = [
    ...catalogCategories.slice(0, 4).map((category) => ({
      label: category.name,
      href: category.href,
    })),
    ...catalogProducts.slice(0, 3).map((product) => ({
      label: product.name,
      href: `/products/${product.slug}`,
    })),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/85 backdrop-blur-xl">
      <Container className="flex h-[4.5rem] items-center gap-3">
        <Logo className="me-auto lg:me-0" />

        <nav
          aria-label="التنقل الرئيسي"
          className="mx-auto hidden items-center gap-7 lg:flex xl:gap-9"
        >
          {primaryNav.map((link) => (
            <Link
              key={link.href + link.label}
              href={link.href}
              className="relative py-2 text-sm font-medium text-plum/75 transition-colors duration-300 hover:text-plum after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-center after:scale-x-0 after:bg-plum/40 after:transition-transform after:duration-300 hover:after:scale-x-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-0.5 sm:gap-1 lg:ms-0">
          <SearchDialog
            products={catalogProducts}
            categories={catalogCategories}
            suggestions={suggestions}
          />

          <Link
            href="/wishlist"
            aria-label={`المفضلة${wishlist.length ? ` — ${formatNumber(wishlist.length)} قطعة` : ""}`}
            className="relative grid size-9 place-items-center rounded-full text-plum transition-colors hover:bg-plum/5 lg:size-10"
          >
            <Heart className="size-[1.15rem]" strokeWidth={1.7} aria-hidden="true" />
            <CountBadge count={wishlist.length} />
          </Link>

          <button
            type="button"
            aria-label={`سلة التسوق${cartCount ? ` — ${formatNumber(cartCount)} منتج` : ""}`}
            onClick={openCart}
            className="relative grid size-9 place-items-center rounded-full text-plum transition-colors hover:bg-plum/5 lg:size-10"
          >
            <ShoppingBag
              className="size-[1.15rem]"
              strokeWidth={1.7}
              aria-hidden="true"
            />
            <CountBadge count={cartCount} />
          </button>

          <span className="mx-1 hidden h-5 w-px bg-line sm:block lg:hidden" aria-hidden="true" />

          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
