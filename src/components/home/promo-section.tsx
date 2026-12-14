import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export function PromoSection() {
  return (
    <section
      id="offer"
      aria-labelledby="offer-title"
      className="scroll-mt-24 py-6 md:py-10"
    >
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-plum text-cream shadow-soft md:rounded-[2.75rem]">
            <div
              className="pointer-events-none absolute -start-24 -top-24 size-72 rounded-full border border-cream/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -start-10 -top-10 size-40 rounded-full border border-cream/10"
              aria-hidden="true"
            />
            <Sparkles
              className="pointer-events-none absolute start-[46%] top-8 hidden size-5 text-butter/70 lg:block"
              aria-hidden="true"
            />

            <div className="grid md:grid-cols-[1.05fr_0.95fr]">
              <div className="relative z-10 flex flex-col justify-center p-7 sm:p-10 md:p-12 lg:p-16">
                <p className="type-eyebrow flex items-center gap-2.5 text-cream/55">
                  <span className="h-px w-6 bg-cream/25" aria-hidden="true" />
                  عرض الأسبوع
                </p>

                <h2
                  id="offer-title"
                  className="type-h2 mt-4 text-balance text-cream"
                >
                  أسبوع العناية،
                  <br />
                  <span className="text-butter">خصم حتى ٣٠٪</span>
                </h2>

                <p className="mt-5 max-w-md text-sm leading-[1.95] text-cream/60 sm:text-[0.95rem]">
                  على مجموعات العناية والمكياج المختارة. علشان إنتي تستاهلي لحظة
                  دلع، كل يوم — مش بس في المناسبات.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Button asChild variant="butter" size="lg">
                    <Link href="/shop?sort=discount">
                      اكتشفي العروض
                      <ArrowLeft aria-hidden="true" />
                    </Link>
                  </Button>
                  <Link
                    href="/shop?sort=best-selling"
                    className="text-xs font-medium text-cream/70 underline-offset-4 transition-colors hover:text-cream hover:underline"
                  >
                    تسوّقي الأكثر مبيعًا
                  </Link>
                </div>

                <p className="mt-6 flex items-center gap-2 text-[0.68rem] text-cream/70">
                  <span className="size-1.5 rounded-full bg-sage" aria-hidden="true" />
                  العرض بينتهي يوم الجمعة · لفترة محدودة
                </p>
              </div>

              <div className="relative min-h-[18rem] md:min-h-[27rem]">
                <Image
                  src="/images/promo.jpg"
                  alt="بورتريه دافئ لفتاة بشعر أحمر على خلفية ترابية"
                  fill
                  sizes="(max-width: 767px) 100vw, 45vw"
                  className="object-cover object-[50%_28%]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-plum/45 via-transparent to-transparent md:bg-gradient-to-l md:from-transparent md:via-transparent md:to-plum/80"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
