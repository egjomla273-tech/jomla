import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { CategoryCard } from "@/components/home/category-card";
import { Reveal } from "@/components/motion/reveal";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getDb } from "@/server/db";
import { listCategories } from "@/server/catalog";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "الفئات",
  description:
    "تسوّقي حسب الفئة: ميك أب، إكسسوارات، إكسسوارات شعر، شنط، عناية، وعطور.",
};

export default async function CategoriesPage() {
  await connection();
  const db = await getDb();
  const categories = await listCategories(db);
  const productCount = categories.reduce(
    (total, category) => total + category.productCount,
    0,
  );

  return (
    <>
      <StorePageHeader
        eyebrow="تسوّقي حسب الفئة"
        title="كل حاجة… على ذوقك"
        description="عوالم صغيرة مليانة تفاصيل: ألوان ناعمة، لمسات ذهبية، وعناية لطيفة تبدأي بها يومك."
        breadcrumbs={[{ label: "الفئات" }]}
        actions={
          <Button asChild variant="outline">
            <Link href="/shop">
              كل المنتجات
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <Container className="py-12 md:py-16">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5">
          {categories.map((category, index) => (
            <Reveal key={category.id} delay={index * 0.05} y={20}>
              <CategoryCard category={category} />
            </Reveal>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[1.75rem] bg-pink/45 px-6 py-7 sm:flex-row sm:text-start">
          <div className="flex items-center gap-3 text-center sm:text-start">
            <span className="hidden size-11 shrink-0 place-items-center rounded-full bg-white text-plum sm:grid">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-semibold text-plum">
                {formatNumber(productCount)} قطعة مستنياك
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                اختاري فئتك، أو تصفحي كل حاجة في مكان واحد.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="white">
            <Link href="/shop">
              تصفحي الكل
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
