/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StockEditor } from "@/components/admin/products/stock-editor";
import { ProductRowActions } from "@/components/admin/products/product-row-actions";
import type { AdminProductListItem } from "@/server/admin-catalog";
import { formatPrice } from "@/lib/utils";

type ProductsTableProps = {
  items: AdminProductListItem[];
};

const dateFormatter = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
});

export function ProductsTable({ items }: ProductsTableProps) {
  return (
    <div className="overflow-x-auto rounded-[1.5rem] border border-line bg-white/70">
      <table className="w-full min-w-[64rem] border-collapse text-sm">
        <caption className="sr-only">
          قائمة المنتجات مع الصورة والاسم ورمز SKU والفئة والسعر والمخزون
          وحالة النشر
        </caption>
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th scope="col" className="px-4 py-3 text-start font-medium">
              المنتج
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              الفئة
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              السعر
            </th>
            <th scope="col" className="px-3 py-3 text-start font-medium">
              المخزون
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
          {items.map((product) => (
            <tr
              key={product.id}
              className="border-b border-line/60 last:border-0 hover:bg-cream/40"
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-pink/40">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.imageAlt}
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
                      href={`/admin/products/${product.id}/edit`}
                      className="line-clamp-2 font-medium text-plum transition-colors hover:text-plum/70"
                    >
                      {product.name}
                    </Link>
                    <span
                      className="mt-0.5 block truncate text-[0.68rem] text-muted"
                      dir="ltr"
                    >
                      {product.sku ? `SKU: ${product.sku}` : `/${product.slug}`}
                    </span>
                  </span>
                </div>
              </td>

              <td className="px-3 py-3 text-xs text-plum/80">
                {product.categoryName}
              </td>

              <td className="px-3 py-3">
                <span className="block whitespace-nowrap font-medium text-plum">
                  {formatPrice(product.price)}
                </span>
                {product.compareAtPrice &&
                product.compareAtPrice > product.price ? (
                  <span className="block whitespace-nowrap text-[0.68rem] text-muted line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                ) : null}
              </td>

              <td className="px-3 py-3">
                <StockEditor
                  productId={product.id}
                  productName={product.name}
                  stock={product.stockQuantity}
                  hasVariants={product.hasVariants}
                />
              </td>

              <td className="px-3 py-3">
                <Badge variant={product.isActive ? "sage" : "outline"}>
                  {product.isActive ? "منشور" : "مسودة"}
                </Badge>
              </td>

              <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                {dateFormatter.format(new Date(product.createdAt))}
              </td>

              <td className="px-4 py-3">
                <ProductRowActions product={product} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
