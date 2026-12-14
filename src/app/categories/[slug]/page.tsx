import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ProductExplorer } from "@/components/store/product-explorer";
import { ExplorerSkeleton } from "@/components/store/explorer-skeleton";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getDb } from "@/server/db";
import { getCategoryBySlug, listProducts, listCategories } from "@/server/catalog";
import { formatNumber } from "@/lib/utils";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const db = await getDb();
  const category = await getCategoryBySlug(db, slug);

  if (!category) return { title: "الفئة مش موجودة" };

  return {
    title: category.name,
    description: category.description,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const db = await getDb();
  const category = await getCategoryBySlug(db, slug);

  if (!category) notFound();

  const products = await listProducts(db, {
    categoryId: category.id,
    onlyActive: true,
  });

  const allCategories = await listCategories(db);

  return (
    <>
      <StorePageHeader
        eyebrow="الفئات"
        title={category.name}
        description={category.description}
        breadcrumbs={[
          { label: "الفئات", href: "/categories" },
          { label: category.name },
        ]}
        actions={
          <Button asChild variant="outline">
            <Link href="/shop">
              كل المنتجات
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        {category.banner ? (
          <div className="relative mt-7 h-36 overflow-hidden rounded-[1.5rem] bg-pink sm:h-44 md:h-52">
            <Image
              src={category.banner}
              alt={category.alt}
              fill
              priority
              sizes="(max-width: 767px) 92vw, 80vw"
              className="object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-l from-plum/45 via-plum/10 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 sm:inset-x-6 sm:bottom-5">
              <p className="max-w-sm text-sm font-medium leading-relaxed text-cream sm:text-base">
                {category.description}
              </p>
              <span className="shrink-0 rounded-full border border-white/30 bg-plum/30 px-3 py-1.5 text-[0.65rem] text-cream backdrop-blur-md">
                {formatNumber(category.productCount)} منتج
              </span>
            </div>
          </div>
        ) : null}
      </StorePageHeader>

      <Container>
        <Suspense fallback={<ExplorerSkeleton />}>
          <ProductExplorer
            products={products}
            categories={allCategories}
            mode="category"
            lockedCategory={category}
            searchPlaceholder={`ابحثي داخل ${category.name}…`}
          />
        </Suspense>
      </Container>
    </>
  );
}