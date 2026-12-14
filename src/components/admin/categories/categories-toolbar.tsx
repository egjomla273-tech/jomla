"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type {
  AdminCategorySort,
  AdminCategoryStatus,
} from "@/server/admin-catalog";

type CategoriesToolbarProps = {
  search: string;
  status: AdminCategoryStatus;
  sort: AdminCategorySort;
};

export function CategoriesToolbar({
  search,
  status,
  sort,
}: CategoriesToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [draftSearch, setDraftSearch] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (syncedSearch !== search) {
    setSyncedSearch(search);
    setDraftSearch(search);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function apply(updates: {
    search?: string;
    status?: string;
    sort?: string;
  }) {
    const next = {
      search: updates.search ?? search,
      status: updates.status ?? status,
      sort: updates.sort ?? sort,
    };
    const params = new URLSearchParams();

    if (next.search.trim()) params.set("search", next.search.trim());
    if (next.status && next.status !== "all") params.set("status", next.status);
    if (next.sort && next.sort !== "sort_asc") {
      params.set("sort", next.sort);
    }

    const query = params.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname);
    });
  }

  function handleSearchChange(value: string) {
    setDraftSearch(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => apply({ search: value }), 350);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);
    apply({ search: draftSearch });
  }

  const hasFilters =
    Boolean(search) || status !== "all" || sort !== "sort_asc";

  return (
    <div className="rounded-[1.5rem] border border-line bg-white/70 p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex-1"
          role="search"
        >
          <label htmlFor="admin-category-search" className="sr-only">
            بحث الفئات
          </label>
          <Search
            className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4 text-muted"
            aria-hidden="true"
          />
          <Input
            id="admin-category-search"
            value={draftSearch}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="ابحثي بالاسم أو الرابط…"
            className="h-11 ps-11 pe-11"
            autoComplete="off"
          />
          {isPending ? (
            <Loader2
              className="absolute inset-y-0 end-4 my-auto size-4 animate-spin text-muted"
              aria-hidden="true"
            />
          ) : null}
        </form>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:w-[24rem]">
          <div>
            <label htmlFor="admin-category-status" className="sr-only">
              حالة النشر
            </label>
            <Select
              id="admin-category-status"
              value={status}
              onChange={(event) => apply({ status: event.target.value })}
              className="h-11"
            >
              <option value="all">كل الحالات</option>
              <option value="active">مفعّلة</option>
              <option value="inactive">غير مفعّلة</option>
            </Select>
          </div>

          <div>
            <label htmlFor="admin-category-sort" className="sr-only">
              الترتيب
            </label>
            <Select
              id="admin-category-sort"
              value={sort}
              onChange={(event) => apply({ sort: event.target.value })}
              className="h-11"
            >
              <option value="sort_asc">ترتيب العرض (الأول)</option>
              <option value="sort_desc">ترتيب العرض (الأخير)</option>
              <option value="name_asc">الاسم (أ — ي)</option>
              <option value="name_desc">الاسم (ي — أ)</option>
              <option value="created_desc">الأحدث أولًا</option>
              <option value="created_asc">الأقدم أولًا</option>
            </Select>
          </div>
        </div>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDraftSearch("");
              if (timerRef.current) clearTimeout(timerRef.current);
              startTransition(() => router.push(pathname));
            }}
            className="shrink-0 text-muted"
          >
            <RotateCcw aria-hidden="true" />
            امسحي الفلاتر
          </Button>
        ) : null}
      </div>
    </div>
  );
}
