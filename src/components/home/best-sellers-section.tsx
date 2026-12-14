import { Reveal } from "@/components/motion/reveal";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/section-heading";
import { Container } from "@/components/ui/container";

type BestSellersSectionProps = {
  products: import("@/types").Product[];
};

export function BestSellersSection({ products }: BestSellersSectionProps) {
  return (
    <section
      id="best-sellers"
      aria-labelledby="best-sellers-title"
      className="relative scroll-mt-24 overflow-hidden bg-pink py-16 md:py-24"
    >
      <div
        className="pointer-events-none absolute -start-20 -top-20 size-72 rounded-full border border-plum/5"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -end-16 size-80 rounded-full border border-plum/5"
        aria-hidden="true"
      />

      <Container className="relative">
        <Reveal>
          <SectionHeading
            titleId="best-sellers-title"
            eyebrow="الأكثر مبيعًا"
            title="اللي الكل تسأل عنها"
            description="القطع اللي مفيش حد استغنى عنها — مجرّبة، محبوبة، ومن القلب."
            action={{ label: "شوفي المزيد", href: "/shop?sort=best-selling" }}
          />
        </Reveal>

        <div className="mt-10">
          <ProductGrid products={products} ranked />
        </div>
      </Container>
    </section>
  );
}
