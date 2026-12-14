import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";

type PaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  params: Record<string, string>;
  itemLabel?: string;
  ariaLabel?: string;
};

function pageWindow(page: number, totalPages: number) {
  const pages = new Set<number>([1, totalPages, page]);
  if (page - 1 > 0) pages.add(page - 1);
  if (page + 1 <= totalPages) pages.add(page + 1);

  const sorted = [...pages].sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];

  sorted.forEach((value, index) => {
    const previous = sorted[index - 1];
    if (previous && value - previous > 1) items.push("ellipsis");
    items.push(value);
  });

  return items;
}

export function ProductsPagination({
  page,
  totalPages,
  total,
  pageSize,
  params,
  itemLabel = "منتج",
  ariaLabel = "ترقيم صفحات المنتجات",
}: PaginationProps) {
  if (totalPages <= 1) {
    return (
      <p className="text-xs text-muted">
        إجمالي {formatNumber(total)} {itemLabel}
      </p>
    );
  }

  function href(target: number) {
    const query = new URLSearchParams(params);
    if (target > 1) query.set("page", String(target));
    else query.delete("page");
    const value = query.toString();
    return value ? `?${value}` : "?";
  }

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-col items-center justify-between gap-3 border-t border-line pt-4 sm:flex-row"
    >
      <p className="text-xs text-muted">
        عرض {formatNumber(from)}–{formatNumber(to)} من{" "}
        {formatNumber(total)} {itemLabel}
      </p>

      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link
            href={href(page - 1)}
            aria-label="الصفحة السابقة"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-plum transition-colors hover:border-plum/30"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-full border border-line bg-white/40 text-muted/50"
          >
            <ChevronRight className="size-4" />
          </span>
        )}

        {pageWindow(page, totalPages).map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className="px-1 text-xs text-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <Link
              key={item}
              href={href(item)}
              aria-current={item === page ? "page" : undefined}
              aria-label={`الصفحة ${item}`}
              className={cn(
                "grid size-9 place-items-center rounded-full text-xs font-medium transition-colors",
                item === page
                  ? "bg-plum text-cream"
                  : "border border-line bg-white text-plum hover:border-plum/30",
              )}
            >
              {formatNumber(item)}
            </Link>
          ),
        )}

        {page < totalPages ? (
          <Link
            href={href(page + 1)}
            aria-label="الصفحة التالية"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-plum transition-colors hover:border-plum/30"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-full border border-line bg-white/40 text-muted/50"
          >
            <ChevronLeft className="size-4" />
          </span>
        )}
      </div>
    </nav>
  );
}
