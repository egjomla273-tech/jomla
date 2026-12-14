import { Reveal } from "@/components/motion/reveal";
import { CategoryCard } from "@/components/home/category-card";
import { SectionHeading } from "@/components/section-heading";
import { Container } from "@/components/ui/container";

export interface CategoriesSectionProps {
  categories: import("@/types").Category[];
}

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  return (
    <section
      id="categories"
      aria-labelledby="categories-title"
      className="scroll-mt-24 bg-white py-16 md:py-24"
    >
      <Container>
        <Reveal>
          <SectionHeading
            titleId="categories-title"
            eyebrow="تسوّقي حسب الفئة"
            title="كل حاجة… على ذوقك"
            description="أربع عوالم صغيرة، فيها كل التفاصيل اللي بتخلي يومك أجمل."
          />
        </Reveal>

        <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {categories.map((category, index) => (
            <Reveal key={category.id} delay={index * 0.07} y={20}>
              <CategoryCard category={category} />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
