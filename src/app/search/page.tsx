import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductExplorer } from "@/components/store/product-explorer";
import { ExplorerSkeleton } from "@/components/store/explorer-skeleton";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Container } from "@/components/ui/container";
import { getDb } from "@/server/db";
import { listCategories, listProducts } from "@/server/catalog";
import type { Product, NavLink } from "@/types";

export const metadata: Metadata = {
  title: "البحث",
  description: "ابحثي في منتجات جُملة بالاسم أو الفئة.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = rawQuery ?? "";
  const db = await getDb();

  // Search runs client-side with Arabic normalization (alef/ya/ta-marbuta
  // variants and diacritics) so results stay consistent with the header
  // dialog. The storefront catalog is small enough to ship in one payload.
  const products: Product[] = query.trim()
    ? await listProducts(db, { onlyActive: true, limit: 500 })
    : [];

  const categories = await listCategories(db);

  // Generate suggestions from active product names and category names
  const activeProducts = await listProducts(db, { onlyActive: true, limit: 10 });
  const suggestionLabels: NavLink[] = [];

  // Add active product names as suggestions (limit to 5)
  const productSuggestions = activeProducts
    .map((p) => ({ label: p.name, href: `/search?q=${encodeURIComponent(p.name)}` }))
    .slice(0, 5);
  suggestionLabels.push(...productSuggestions);

  // Add active category names as suggestions (limit to 5)
  const categorySuggestions = categories.map((c) => ({
    label: c.name,
    href: `/search?q=${encodeURIComponent(c.name)}`,
  }));
  suggestionLabels.push(...categorySuggestions.slice(0, 5));

  return (
    <>
      <StorePageHeader
        eyebrow="البحث"
        title="بتدوري على إيه؟"
        description="اكتبي اسم المنتج أو الفئة، وهنعرض لك كل القطع اللي تشبه بحثك — بالعربي."
        breadcrumbs={[{ label: "البحث" }]}
        tone="pink"
      />

      <Container>
        <Suspense fallback={<ExplorerSkeleton />}>
          <ProductExplorer
            products={products}
            categories={categories}
            mode="search"
            suggestions={suggestionLabels}
            searchPlaceholder="ابحثي بالاسم أو الفئة…"
          />
        </Suspense>
      </Container>
    </>
  );
}
