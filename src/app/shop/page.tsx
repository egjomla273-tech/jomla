import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductExplorer } from "@/components/store/product-explorer";
import { ExplorerSkeleton } from "@/components/store/explorer-skeleton";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Container } from "@/components/ui/container";
import { getDb } from "@/server/db";
import { listCategories, listProducts } from "@/server/catalog";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "كل المنتجات",
  description: "تصفحي كل قطع جُملة: ميك أب، إكسسوارات، عطور، عناية، وشنط مختارة بعناية.",
};

async function getShopData() {
  const db = await getDb();
  const [products, categories] = await Promise.all([
    listProducts(db, { limit: 500, onlyActive: true }),
    listCategories(db),
  ]);
  return { products, categories };
}

export default async function ShopPage() {
  await connection();
  const { products, categories } = await getShopData();

  return (
    <>
      <StorePageHeader
        eyebrow="المتجر"
        title="كل القطع، على ذوقك"
        description={`${formatNumber(products.length)} قطعة مختارة بعناية — من لمسة ميك أب ناعمة لإكسسوار يكمّل يومك.`}
        breadcrumbs={[{ label: "كل المنتجات" }]}
      />

      <Container>
        <Suspense fallback={<ExplorerSkeleton />}>
          <ProductExplorer
            products={products}
            categories={categories}
            mode="shop"
          />
        </Suspense>
      </Container>
    </>
  );
}