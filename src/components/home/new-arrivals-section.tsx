import { MoveLeft } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { ProductRail } from "@/components/product/product-rail";
import { SectionHeading } from "@/components/section-heading";
import { Container } from "@/components/ui/container";

type NewArrivalsSectionProps = {
  products: import("@/types").Product[];
};

export function NewArrivalsSection({ products }: NewArrivalsSectionProps) {
  return (
    <section
      id="new-arrivals"
      aria-labelledby="new-arrivals-title"
      className="scroll-mt-24 py-16 md:py-24"
    >
      <Container>
        <Reveal>
          <SectionHeading
            titleId="new-arrivals-title"
            eyebrow="وصل حديثًا"
            title="قطع وقعنا في حبها"
            description="مختارات جديدة بلمسة ناعمة، بتليق على إطلالاتك اليومية والمناسبات الصغيرة."
            action={{ label: "تصفّحي الكل", href: "/shop?sort=newest" }}
          />
        </Reveal>

        <Reveal className="mt-9" delay={0.05}>
          <ProductRail products={products} />
        </Reveal>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.68rem] text-muted md:hidden">
          <MoveLeft className="size-3.5" aria-hidden="true" />
          اسحبي عشان تشوفي المزيد
        </p>
      </Container>
    </section>
  );
}
