"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useMemo,
  useState,
  useTransition,
} from "react";
import {
  ArrowLeft,
  PackageSearch,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import {
  ProductFilters,
  type FilterValue,
} from "@/components/store/product-filters";
import { EmptyState } from "@/components/store/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  SheetContent,
} from "@/components/ui/dialog";
import {
  discountPercent,
  getCategoryName,
  getPriceRange,
  isInStock,
  searchProducts,
} from "@/lib/catalog";
import { cn, formatNumber } from "@/lib/utils";
import type { Category, NavLink, Product } from "@/types";

type ProductExplorerProps = {
  products: Product[];
  categories: Category[];
  mode?: "shop" | "category" | "search";
  lockedCategory?: Category;
  searchPlaceholder?: string;
  suggestions?: NavLink[];
};

const sortOptions = [
  { value: "featured", label: "المختارة" },
  { value: "newest", label: "لسه وصل" },
  { value: "best-selling", label: "الأكثر مبيعًا" },
  { value: "price-asc", label: "السعر: من الأقل" },
  { value: "price-desc", label: "السعر: من الأعلى" },
  { value: "rating", label: "الأعلى تقييمًا" },
  { value: "discount", label: "أعلى خصم" },
];

function sortProducts(list: Product[], sort: string) {
  const result = [...list];

  switch (sort) {
    case "price-asc":
      return result.sort((a, b) => a.price - b.price);
    case "price-desc":
      return result.sort((a, b) => b.price - a.price);
    case "rating":
      return result.sort(
        (a, b) =>
          (b.rating ?? 0) - (a.rating ?? 0) ||
          (b.reviewCount ?? 0) - (a.reviewCount ?? 0),
      );
    case "best-selling":
      return result.sort(
        (a, b) =>
          Number(Boolean(b.bestSeller)) - Number(Boolean(a.bestSeller)) ||
          (b.reviewCount ?? 0) - (a.reviewCount ?? 0),
      );
    case "newest":
      return result.sort(
        (a, b) =>
          Number(Boolean(b.newArrival)) - Number(Boolean(a.newArrival)),
      );
    case "discount":
      return result.sort(
        (a, b) =>
          (discountPercent(b) ?? -1) - (discountPercent(a) ?? -1),
      );
    default:
      return result.sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          Number(Boolean(b.bestSeller)) - Number(Boolean(a.bestSeller)) ||
          (b.rating ?? 0) - (a.rating ?? 0),
      );
  }
}

function parseNumber(value: string | null) {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function ProductExplorer({
  products,
  categories,
  mode = "shop",
  lockedCategory,
  searchPlaceholder,
  suggestions,
}: ProductExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = searchParams.get("q") ?? "";
  const categoryParam = searchParams.get("category") ?? "";
  const available = searchParams.get("available") === "1";
  const min = parseNumber(searchParams.get("min"));
  const max = parseNumber(searchParams.get("max"));
  const sort = searchParams.get("sort") ?? "featured";

  const [term, setTerm] = useState(query);
  const [syncedQuery, setSyncedQuery] = useState(query);

  if (query !== syncedQuery) {
    setSyncedQuery(query);
    setTerm(query);
  }

  const priceBounds = useMemo(() => getPriceRange(products), [products]);

  const filterValue: FilterValue = {
    category: categoryParam,
    min,
    max,
    available,
  };

  const activeFilterCount =
    Number(Boolean(query)) +
    Number(Boolean(categoryParam)) +
    Number(min !== undefined || max !== undefined) +
    Number(available);

  const isSearchMode = mode === "search";
  const searchIdle = isSearchMode && !query.trim();

  const filtered = useMemo(() => {
    if (searchIdle) return [];

    let list = [...products];

    if (mode === "shop" && categoryParam) {
      list = list.filter((product) => product.categoryId === categoryParam);
    }

    if (query.trim()) {
      list = searchProducts(query, list);
    }

    if (available) {
      list = list.filter(isInStock);
    }

    if (min !== undefined) {
      list = list.filter((product) => product.price >= min);
    }

    if (max !== undefined) {
      list = list.filter((product) => product.price <= max);
    }

    return sortProducts(list, sort);
  }, [
    products,
    mode,
    categoryParam,
    query,
    available,
    min,
    max,
    sort,
    searchIdle,
  ]);

  function navigate(
    updates: Record<string, string | null>,
  ) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    });

    const queryString = params.toString();
    startTransition(() => {
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    });
  }

  function applyFilters(next: Partial<FilterValue>) {
    const updates: Record<string, string | null> = {};

    if ("category" in next) updates.category = next.category || null;
    if ("available" in next) updates.available = next.available ? "1" : null;
    if ("min" in next) {
      updates.min = next.min !== undefined ? String(next.min) : null;
    }
    if ("max" in next) {
      updates.max = next.max !== undefined ? String(next.max) : null;
    }

    navigate(updates);
  }

  function clearAll() {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate({ q: term.trim() || null });
  }

  function clearSearch() {
    setTerm("");
    navigate({ q: null });
  }

  const categoryChips =
    mode === "shop"
      ? [
          { id: "", label: "الكل", count: products.length },
          ...categories.map((category) => ({
            id: category.id,
            label: category.name,
            count: category.productCount,
          })),
        ]
      : [];

  const filterPanel = (
    <ProductFilters
      categories={categories}
      value={filterValue}
      priceBounds={priceBounds}
      showCategories={mode === "shop"}
      onChange={applyFilters}
      onClear={clearAll}
    />
  );

  return (
    <section aria-label="تصفح المنتجات" className="pb-16 pt-6 md:pb-24">
      <div className="flex flex-col gap-4">
        <form onSubmit={submitSearch} className="relative w-full">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={
              searchPlaceholder ??
              (lockedCategory
                ? `ابحثي داخل ${lockedCategory.name}…`
                : "ابحثي بالاسم أو الفئة…")
            }
            className="h-12 bg-white pe-28 ps-11 shadow-card"
            aria-label="ابحثي في المنتجات"
          />
          {term ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="مسح البحث"
              className="absolute end-[5.4rem] top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-cream hover:text-plum"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="submit"
            className="absolute end-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-plum px-4 text-xs font-medium text-cream transition-opacity hover:opacity-90"
          >
            بحث
          </button>
        </form>

        {searchIdle ? (
          <div className="mt-4 rounded-[1.75rem] border border-line bg-white/55 p-6 sm:p-8">
            <span className="grid size-12 place-items-center rounded-full bg-pink/70 text-plum">
              <PackageSearch className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-semibold text-plum">
              بتدوري على إيه؟
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
              اكتبي اسم المنتج أو الفئة، وهنجيب لك كل اللي يشبه بحثك.
            </p>

            <p className="type-eyebrow mt-6">جرّبي</p>
            {suggestions && suggestions.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion.label}
                    type="button"
                    onClick={() => {
                      setTerm(suggestion.label);
                      navigate({ q: suggestion.label });
                    }}
                    className="rounded-full border border-plum/15 bg-white px-3.5 py-1.5 text-xs text-plum transition-colors hover:border-plum/35"
                  >
                    {suggestion.label}
                  </button>
                ))}
              </div>
            ) : null}

            <p className="type-eyebrow mt-7">أو تصفحي الفئات</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={category.href}
                  className="rounded-full border border-line bg-cream px-3.5 py-1.5 text-xs text-plum transition-colors hover:border-plum/25"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <>
            {mode === "shop" ? (
              <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:px-0">
                {categoryChips.map((chip) => {
                  const active = categoryParam === chip.id;
                  return (
                    <button
                      key={chip.id || "all"}
                      type="button"
                      onClick={() =>
                        applyFilters({ category: chip.id })
                      }
                      className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors",
                        active
                          ? "border-plum bg-plum text-cream"
                          : "border-line bg-white/70 text-plum/75 hover:border-plum/25 hover:bg-white",
                      )}
                    >
                      {chip.label}
                      <span
                        className={cn(
                          "text-[0.6rem]",
                          active ? "text-cream/60" : "text-muted",
                        )}
                      >
                        {formatNumber(chip.count)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[0.72rem] text-muted" aria-live="polite">
                <span className="font-semibold text-plum">
                  {formatNumber(filtered.length)}
                </span>{" "}
                منتج
                {query.trim() ? (
                  <>
                    {" "}
                    لـ «<span className="text-plum">{query.trim()}</span>»
                  </>
                ) : null}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-medium text-plum transition-colors hover:border-plum/25 lg:hidden"
                >
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                  فلترة
                  {activeFilterCount > 0 ? (
                    <span className="grid size-4 place-items-center rounded-full bg-plum text-[0.58rem] text-cream">
                      {formatNumber(activeFilterCount)}
                    </span>
                  ) : null}
                </button>

                <Select
                  value={sort}
                  onChange={(event) => navigate({ sort: event.target.value })}
                  aria-label="ترتيب المنتجات"
                  className="h-10 w-40 text-xs sm:w-44"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {activeFilterCount > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {query ? (
                  <FilterChip
                    label={`بحث: ${query}`}
                    onRemove={() => {
                      setTerm("");
                      navigate({ q: null });
                    }}
                  />
                ) : null}
                {categoryParam ? (
                  <FilterChip
                    label={getCategoryName(categoryParam, categories)}
                    onRemove={() => applyFilters({ category: "" })}
                  />
                ) : null}
                {min !== undefined || max !== undefined ? (
                  <FilterChip
                    label={`السعر: ${min !== undefined ? formatNumber(min) : "٠"} — ${
                      max !== undefined ? formatNumber(max) : "∞"
                    }`}
                    onRemove={() =>
                      applyFilters({ min: undefined, max: undefined })
                    }
                  />
                ) : null}
                {available ? (
                  <FilterChip
                    label="المتوفر بس"
                    onRemove={() => applyFilters({ available: false })}
                  />
                ) : null}
                <button
                  type="button"
                  onClick={clearAll}
                  className="ms-1 text-[0.66rem] font-medium text-plum/60 underline-offset-4 transition-colors hover:text-plum hover:underline"
                >
                  مسح الكل
                </button>
              </div>
            ) : null}

            <div
              className={cn(
                "mt-1 flex gap-8 transition-opacity duration-300",
                isPending && "pointer-events-none opacity-50",
              )}
              aria-busy={isPending}
            >
              <aside className="hidden w-60 shrink-0 lg:block">
                <div className="sticky top-24 rounded-[1.5rem] border border-line bg-white/55 p-4">
                  {filterPanel}
                </div>
              </aside>

              <div className="min-w-0 flex-1">
                {filtered.length > 0 ? (
                  <ProductGrid
                    products={filtered}
                    className="lg:grid-cols-3 lg:gap-x-5 2xl:grid-cols-4"
                  />
                ) : (
                  <EmptyState
                    icon={SearchX}
                    title={
                      isSearchMode
                        ? "مفيش نتائج لبحثك"
                        : "مفيش منتجات بالفلاتر دي"
                    }
                    description={
                      isSearchMode
                        ? "جرّبي كلمة أبسط أو امسحي بعض الفلاتر، وهتلاقي حاجة تشبهك."
                        : "جرّبي توسّعي نطاق السعر أو اختاري فئة تانية."
                    }
                  >
                    <Button
                      type="button"
                      onClick={clearAll}
                      className="w-full"
                    >
                      مسح البحث والفلاتر
                    </Button>
                  </EmptyState>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          className="max-w-sm bg-cream"
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <DialogTitle className="text-lg font-semibold text-plum">
                الفلاتر
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted">
                {formatNumber(filtered.length)} منتج مطابق
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              aria-label="إغلاق الفلاتر"
              className="grid size-9 place-items-center rounded-full border border-line bg-white/70 text-plum"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5">
            {filterPanel}
          </div>

          <div className="border-t border-line bg-cream/95 p-4">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => setFiltersOpen(false)}
            >
              عرض {formatNumber(filtered.length)} منتج
              <ArrowLeft aria-hidden="true" />
            </Button>
          </div>
        </SheetContent>
      </Dialog>
    </section>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-plum/8 px-2.5 py-1 text-[0.66rem] text-plum">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`إزالة فلتر ${label}`}
        className="grid size-4 place-items-center rounded-full text-plum/50 transition-colors hover:bg-plum/10 hover:text-plum"
      >
        <X className="size-2.5" aria-hidden="true" />
      </button>
    </span>
  );
}
