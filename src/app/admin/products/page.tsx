import Link from "next/link";
import { PackageOpen, PackagePlus, Plus, SearchX } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/store/empty-state";
import { ProductsToolbar } from "@/components/admin/products/products-toolbar";
import { ProductsTable } from "@/components/admin/products/products-table";
import { ProductsPagination } from "@/components/admin/products/products-pagination";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { listCategories } from "@/server/catalog";
import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  listAdminProductsPage,
  normalizeProductSort,
  normalizeProductStatus,
} from "@/server/admin-catalog";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminProductsPage({
  searchParams,
}: ProductsPageProps) {
  const admin = await requireAdmin();
  const params = await searchParams;

  const search = (first(params.search) ?? "").trim().slice(0, 120);
  const categoryId = first(params.categoryId) ?? "";
  const status = normalizeProductStatus(first(params.status));
  const sort = normalizeProductSort(first(params.sort));
  const parsedPage = Number(first(params.page) ?? "1");
  const page = Number.isFinite(parsedPage) ? parsedPage : 1;

  const db = await getDb();
  const [result, categories] = await Promise.all([
    listAdminProductsPage(db, {
      page,
      pageSize: ADMIN_PRODUCTS_PAGE_SIZE,
      search,
      categoryId,
      status,
      sort,
    }),
    listCategories(db, { includeInactive: true }),
  ]);

  const hasFilters =
    Boolean(search) || Boolean(categoryId) || status !== "all";
  const tableParams: Record<string, string> = {};
  if (search) tableParams.search = search;
  if (categoryId) tableParams.categoryId = categoryId;
  if (status !== "all") tableParams.status = status;
  if (sort !== "created_desc") tableParams.sort = sort;

  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-medium text-muted">
              لوحة الإدارة · {admin.name}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-plum sm:text-3xl">
                المنتجات
              </h1>
              <Badge variant="soft">
                {formatNumber(result.total)} منتج
              </Badge>
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              ضيفي المنتجات وعدّلي الأسعار والمخزون والصور وحالة النشر.
              التغييرات بتظهر في المتجر على طول بعد الحفظ.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/categories">إدارة الفئات</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">العودة للمتجر</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/products/new">
                <Plus aria-hidden="true" />
                إضافة منتج
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <ProductsToolbar
            search={search}
            categoryId={categoryId}
            status={status}
            sort={sort}
            categories={categories.map((category) => ({
              id: category.id,
              name: category.name,
            }))}
          />
        </div>

        <div className="mt-5">
          {result.total === 0 ? (
            hasFilters ? (
              <EmptyState
                icon={SearchX}
                title="مفيش منتجات مطابقة"
                description="جرّبي تغيّري كلمات البحث أو الفلاتر عشان تلاقي المنتج اللي بتدوري عليه."
                action={{ label: "امسحي الفلاتر", href: "/admin/products" }}
                secondaryAction={{
                  label: "إضافة منتج",
                  href: "/admin/products/new",
                }}
              />
            ) : (
              <EmptyState
                icon={PackageOpen}
                title="لسه مفيش منتجات"
                description="ابدئي بإضافة أول منتج عشان يظهر في كتالوج المتجر. تقدري تضيفي الصور والأسعار والخيارات من نموذج الإضافة."
                action={{
                  label: "إضافة أول منتج",
                  href: "/admin/products/new",
                }}
              />
            )
          ) : (
            <>
              <ProductsTable items={result.items} />
              <div className="mt-4">
                <ProductsPagination
                  page={result.page}
                  totalPages={result.totalPages}
                  total={result.total}
                  pageSize={result.pageSize}
                  params={tableParams}
                />
              </div>
            </>
          )}
        </div>

        {result.total > 0 ? (
          <p className="mt-6 flex items-center justify-center gap-1.5 text-[0.68rem] text-muted">
            <PackagePlus className="size-3.5" aria-hidden="true" />
            تقدري تعدّلي المخزون على طول من الجدول للمنتجات اللي مالهاش
            خيارات.
          </p>
        ) : null}
      </Container>
    </div>
  );
}
