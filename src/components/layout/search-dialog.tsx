"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Category, NavLink, Product } from "@/types";
import {
  normalizeArabic,
  searchProducts,
} from "@/lib/catalog";
import { formatPrice, isExternalImageUrl } from "@/lib/utils";

export interface SearchDialogProps {
  categories?: Category[];
  products?: Product[];
  suggestions?: NavLink[];
}

export function SearchDialog({
  categories,
  products,
  suggestions,
}: SearchDialogProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const results = useMemo(() => {
    const term = query.trim();
    if (!term) return [];
    return searchProducts(term, products ?? []).slice(0, 5);
  }, [query, products]);

  const categoryResults = useMemo(() => {
    const term = normalizeArabic(query.trim());
    if (!term) return [];
    return (
      (categories ?? [])
        .filter(
          (category) =>
            normalizeArabic(category.name).includes(term) ||
            normalizeArabic(category.description).includes(term),
        )
        .slice(0, 3) ?? []
    );
  }, [query, categories]);

  function goToSearch(term: string) {
    const trimmed = term.trim();
    setOpen(false);
    setQuery("");
    router.push(
      trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search",
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="بحث"
          className="grid size-9 place-items-center rounded-full text-plum transition-colors hover:bg-plum/5 lg:size-10"
        >
          <Search className="size-[1.15rem]" strokeWidth={1.7} aria-hidden="true" />
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-xl">
        <DialogTitle className="type-h3 mb-1 text-plum">
          بتدوّري على إيه؟
        </DialogTitle>
        <DialogDescription className="sr-only">
          ابحثي في منتجات جُملة بالاسم أو الفئة
        </DialogDescription>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            goToSearch(query);
          }}
          className="relative mt-4"
        >
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ميك أب، عطر، أقراط…"
            className="h-12 bg-white pe-24 ps-11"
            aria-label="ابحثي في المنتجات"
          />
          <button
            type="submit"
            className="absolute end-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-plum px-4 text-xs font-medium text-cream transition-opacity hover:opacity-90"
          >
            بحث
          </button>
        </form>

        <div className="mt-5 max-h-[55vh] overflow-y-auto pe-1">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="type-eyebrow">
              {query.trim() ? "النتائج" : "الأكثر بحثًا"}
            </p>
            {query.trim() ? (
              <button
                type="button"
                onClick={() => goToSearch(query)}
                className="text-[0.7rem] font-medium text-plum/70 underline-offset-4 hover:text-plum hover:underline"
              >
                شوفي كل النتائج
              </button>
            ) : null}
          </div>

          {query.trim() ? (
            results.length > 0 ? (
              <ul className="space-y-1">
                {results.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setQuery("");
                        router.push(`/products/${product.slug}`);
                      }}
                      className="group flex w-full items-center gap-3 rounded-2xl p-2 text-start transition-colors hover:bg-white"
                    >
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-pink/60">
                        <Image
                          src={product.images[0]}
                          alt=""
                          fill
                          sizes="48px"
                          unoptimized={isExternalImageUrl(product.images[0])}
                          className="object-cover"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-plum">
                          {product.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {formatPrice(product.price)}
                        </span>
                      </span>
                      <ArrowLeft
                        className="size-4 text-plum/35 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-plum"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl bg-white/60 px-4 py-6 text-center">
                <p className="text-sm text-plum">ملقيناش حاجة بالاسم ده.</p>
                <p className="mt-1 text-xs text-muted">
                  جرّبي كلمة أبسط، زي «عطر» أو «ميك أب».
                </p>
              </div>
            )
          ) : (
            <ul className="space-y-1">
              {suggestions?.slice(0, 4)?.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => setQuery(item.label)}
                    className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-start transition-colors hover:bg-white"
                  >
                    <span className="grid size-9 place-items-center rounded-full bg-white text-plum/50">
                      <Search className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="flex-1 text-sm text-plum">{item.label}</span>
                    <ArrowLeft className="size-3.5 text-plum/30" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {categoryResults.length > 0 ? (
            <div className="mt-4 border-t border-line pt-4">
              <p className="type-eyebrow mb-2">فئات مطابقة</p>
              <div className="flex flex-wrap gap-2">
                {categoryResults.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      router.push(category.href);
                    }}
                    className="rounded-full border border-plum/15 bg-white px-3 py-1.5 text-xs text-plum transition-colors hover:border-plum/30"
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {!query.trim() ? (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="type-eyebrow">جرّبي:</span>
            {suggestions?.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setQuery(item.label)}
                className="rounded-full border border-plum/15 bg-white/60 px-3 py-1.5 text-xs text-plum transition-colors hover:border-plum/30 hover:bg-white"
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
