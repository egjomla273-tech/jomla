"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search, Maximize } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ShippingTableProps = {
  search: string;
  status: "all" | "active" | "inactive";
};

export function ShippingToolbar({
  search,
  status,
}: ShippingTableProps) {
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
  }) {
    const next = {
      search: updates.search ?? search,
      status: updates.status ?? status,
    };
    const params = new URLSearchParams();

    if (next.search.trim()) params.set("search", next.search.trim());
    if (next.status && next.status !== "all") params.set("status", next.status);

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

  return (
    <div className="rounded-[1.5rem] border border-line bg-white/70 p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex-1"
          role="search"
        >
          <label htmlFor="admin-shipping-search" className="sr-only">
            بحث مناطق الشحن
          </label>
          <Search
            className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4 text-muted"
            aria-hidden="true"
          />
          <Input
            id="admin-shipping-search"
            value={draftSearch}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="ابحثي باسم المنطقة…"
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
            <label htmlFor="admin-shipping-status" className="sr-only">
              الحالة
            </label>
            <Select
              id="admin-shipping-status"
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
              <Maximize aria-hidden="true" />
              امسحي الفلاتر
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}