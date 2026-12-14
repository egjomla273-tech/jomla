import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export type Breadcrumb = {
  label: string;
  href?: string;
};

type BreadcrumbsProps = {
  items: Breadcrumb[];
  className?: string;
};

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  return (
    <nav aria-label="مسار التنقل" className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-[0.68rem] text-muted">
        <li>
          <Link
            href="/"
            className="transition-colors hover:text-plum"
          >
            الرئيسية
          </Link>
        </li>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              <ChevronLeft className="size-3 text-plum/25" aria-hidden="true" />
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="transition-colors hover:text-plum"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn(last && "font-medium text-plum")}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
