import Link from "next/link";
import { FolderOpen, FolderPlus, Plus, SearchX } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/store/empty-state";
import { CategoriesToolbar } from "@/components/admin/categories/categories-toolbar";
import { CategoriesTable } from "@/components/admin/categories/categories-table";
import { ProductsPagination } from "@/components/admin/products/products-pagination";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db";
import {
  ADMIN_CATEGORIES_PAGE_SIZE,
  listAdminCategoriesPage,
  normalizeCategorySort,
  normalizeCategoryStatus,
} from "@/server/admin-catalog";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type CategoriesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminCategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const admin = await requireAdmin();
  const params = await searchParams;

  const search = (first(params.search) ?? "").trim().slice(0, 120);
  const status = normalizeCategoryStatus(first(params.status));
  const sort = normalizeCategorySort(first(params.sort));
  const parsedPage = Number(first(params.page) ?? "1");
  const page = Number.isFinite(parsedPage) ? parsedPage : 1;

  const db = await getDb();
  const result = await listAdminCategoriesPage(db, {
    page,
    pageSize: ADMIN_CATEGORIES_PAGE_SIZE,
    search,
    status,
    sort,
  });

  const hasFilters = Boolean(search) || status !== "all";
  const tableParams: Record<string, string> = {};
  if (search) tableParams.search = search;
  if (status !== "all") tableParams.status = status;
  if (sort !== "sort_asc") tableParams.sort = sort;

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
                الفئات
              </h1>
              <Badge variant="soft">
                {formatNumber(result.total)} فئة
              </Badge>
            </div>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                رتّبي فئات المتجر وصورها وترتيب ظهورها. التغييرات بتظهر على طول
                في المتجر وفي نماذج إضافة المنتجات.
              </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/products">إدارة المنتجات</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/categories/new">
                <Plus aria-hidden="true" />
                إضافة فئة
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <CategoriesToolbar search={search} status={status} sort={sort} />
        </div>

        <div className="mt-5">
          {result.total === 0 ? (
            hasFilters ? (
              <EmptyState
                icon={SearchX}
                title="مفيش فئات مطابقة"
                description="جرّبي تغيّري كلمات البحث أو الفلاتر عشان تلاقي الفئة اللي بتدوري عليها."
                action={{ label: "امسحي الفلاتر", href: "/admin/categories" }}
                secondaryAction={{
                  label: "إضافة فئة",
                  href: "/admin/categories/new",
                }}
              />
            ) : (
              <EmptyState
                icon={FolderOpen}
                title="لسه مفيش فئات"
                description="ابدئي بإضافة أول فئة عشان تظهر في المتجر وتقدري تربطي المنتجات بيها."
                action={{
                  label: "إضافة أول فئة",
                  href: "/admin/categories/new",
                }}
              />
            )
          ) : (
            <>
              <CategoriesTable items={result.items} />
              <div className="mt-4">
                <ProductsPagination
                  page={result.page}
                  totalPages={result.totalPages}
                  total={result.total}
                  pageSize={result.pageSize}
                  params={tableParams}
                  itemLabel="فئة"
                  ariaLabel="ترقيم صفحات الفئات"
                />
              </div>
            </>
          )}
        </div>

        {result.total > 0 ? (
          <p className="mt-6 flex items-center justify-center gap-1.5 text-[0.68rem] text-muted">
            <FolderPlus className="size-3.5" aria-hidden="true" />
            مش هتقدري تحذفي فئة فيها منتجات — انقلي المنتجات الأول عشان نحافظ على
            سلامة البيانات.
          </p>
        ) : null}
      </Container>
    </div>
  );
}
