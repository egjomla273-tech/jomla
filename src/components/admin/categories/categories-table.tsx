/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CategoryRowActions } from "@/components/admin/categories/category-row-actions";
import type { AdminCategoryListItem } from "@/server/admin-catalog";
import { formatNumber } from "@/lib/utils";

type CategoriesTableProps = {
  items: AdminCategoryListItem[];
};

const dateFormatter = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
});

export function CategoriesTable({ items }: CategoriesTableProps) {
  return (
    <div className="overflow-x-auto rounded-[1.5rem] border border-line bg-white/70">
      <table className="w-full min-w-[58rem] border-collapse text-sm">
        <caption className="sr-only">
          قائمة الفئات مع الصورة والاسم والرابط والوصف وعدد المنتجات وحالة
          التفعيل وترتيب العرض وتاريخ الإنشاء
        </caption>
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th scope="col" className="px-4 py-3 text-start font-medium">
              الفئة
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              الوصف
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              المنتجات
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              الترتيب
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              الحالة
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              تاريخ الإنشاء
            </th>
            <th scope="col" className="px-4 py-3 text-end font-medium">
              إجراءات
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((category) => (
            <tr
              key={category.id}
              className="border-b border-line/60 last:border-0 hover:bg-cream/40"
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-pink/40">
                    {category.imageUrl ? (
                      <img
                        src={category.imageUrl}
                        alt={category.imageAlt}
                        width={48}
                        height={48}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <ImageOff
                        className="size-4 text-muted"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <Link
                      href={`/admin/categories/${category.id}/edit`}
                      className="line-clamp-2 font-medium text-plum transition-colors hover:text-plum/70"
                    >
                      {category.name}
                    </Link>
                    <span
                      className="mt-0.5 block truncate text-[0.68rem] text-muted"
                      dir="ltr"
                    >
                      /{category.slug}
                    </span>
                  </span>
                </div>
              </td>

              <td className="max-w-[16rem] px-3 py-3 text-xs text-plum/80">
                <span className="line-clamp-2">
                  {category.description || "—"}
                </span>
              </td>

              <td className="px-3 py-3">
                <Link
                  href={`/admin/products?categoryId=${encodeURIComponent(category.id)}`}
                  className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-plum transition-colors hover:bg-pink/50"
                >
                  {formatNumber(category.productCount)}
                </Link>
              </td>

              <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                {formatNumber(category.sortOrder)}
              </td>

              <td className="px-3 py-3">
                <Badge variant={category.isActive ? "sage" : "outline"}>
                  {category.isActive ? "مفعّلة" : "غير مفعّلة"}
                </Badge>
              </td>

              <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                {dateFormatter.format(new Date(category.createdAt))}
              </td>

              <td className="px-4 py-3">
                <CategoryRowActions category={category} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
