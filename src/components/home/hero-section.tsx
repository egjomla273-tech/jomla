import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Gift, Sparkles, Star, Truck } from "lucide-react";
import { FlowerMark } from "@/components/brand/logo";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatPrice } from "@/lib/utils";

type HeroSectionProps = {
  newArrivals: import("@/types").Product[];
};

const trustSignals = [
  { label: "توصيل سريع", icon: Truck },
  { label: "تغليف هدية", icon: Gift },
  { label: "مختارة بعناية", icon: Sparkles },
] as const;

export function HeroSection({ newArrivals }: HeroSectionProps) {
  const heroPick = newArrivals.find(
    (product) => product.id === "amber-perfume",
  );

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60%] bg-[radial-gradient(ellipse_at_top,_rgba(242,220,229,0.65),_transparent_65%)]"
        aria-hidden="true"
      />

      <Container className="relative grid items-center gap-12 pb-16 pt-6 sm:pt-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 lg:pb-24 lg:pt-14 xl:gap-16">
        <div className="order-2 lg:order-1">
          <Reveal delay={0.08}>
            <h1
              id="hero-title"
              className="leading-16 type-display text-balance text-plum text-5xl"
            >
              &quot;تفاصيل صغيرة
              <br />
              <span className="ms-9 relative inline-block">
                تُشبهك تمامًا.&quot;
                <svg
                  viewBox="0 0 220 12"
                  className="absolute inset-x-0 -bottom-2 h-2.5 w-full text-lavender"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8.5C58 3.5 142 2.5 217 7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="type-lead mt-7 max-w-lg">
              من لمسة ميك آب بتحبيها لإكسسوار يلفت انتباهك، هنا هتلاقي تفاصيل
              لطيفة تضيف لإطلالتك لمستك الخاصة، وتخلي كل يوم فيه حاجة تشبهك.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/shop?sort=newest">
                 	شوفي الجديد
                  <ArrowLeft aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/categories">اكتشفي مجموعاتنا</Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.32}>
            <div className="mt-7 flex items-center gap-2.5">
              <span className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="size-3.5 fill-butter-deep text-butter-deep"
                  />
                ))}
              </span>
              <p className="text-xs text-muted">
                <span className="font-semibold text-plum">٤٫٩ من ٥</span>
                <span className="mx-1.5 text-plum/20" aria-hidden="true">
                  ·
                </span>
                أكثر من ١٢٠٠ تقييم
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.4}>
            <ul className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-line/80 pt-6">
              {trustSignals.map((signal) => (
                <li
                  key={signal.label}
                  className="flex items-center gap-1.5 text-[0.72rem] text-plum/70"
                >
                  <signal.icon
                    className="size-3.5 text-plum/45"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  {signal.label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <div className="relative order-1 mx-auto w-full max-w-[29rem] lg:order-2 lg:max-w-none">
          <div
            className="absolute -inset-x-3 bottom-8 top-4 rounded-t-[11rem] rounded-b-[2.5rem] bg-pink/60 sm:-inset-x-5"
            aria-hidden="true"
          />
          <div
            className="absolute -end-5 top-1/3 size-28 rounded-full bg-lavender/50 blur-[1px] sm:size-36"
            aria-hidden="true"
          />

          <Reveal y={18} duration={0.85}>
            <div className="relative h-[23rem] overflow-hidden rounded-t-[10rem] rounded-b-[2.25rem] border-[6px] border-white/65 bg-pink shadow-soft sm:h-[30rem] lg:h-[38rem]">
              <Image
                src="/images/hero.jpg"
                alt="بورتريه جمالي لامرأة بمكياج ناعم على خلفية دافئة"
                fill
                priority
                sizes="(max-width: 1023px) 92vw, 46vw"
                className="object-cover object-[50%_22%]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-plum/25 via-transparent to-transparent"
                aria-hidden="true"
              />
            </div>
          </Reveal>

          <span
            className="absolute -start-3 top-8 grid size-[5.2rem] -rotate-6 place-items-center rounded-full bg-butter text-center text-[0.62rem] font-semibold leading-snug text-plum shadow-lift sm:-start-5 sm:size-24 sm:text-[0.68rem]"
            aria-hidden="true"
          >
            <span>
              خصم حتى
              <span className="mt-0.5 block text-xl leading-none">٣٠٪</span>
              <span className="mt-0.5 block text-[0.55rem] font-medium text-plum/85">
                على الجديد
              </span>
            </span>
          </span>

          <FlowerMark
            className="absolute -bottom-2 start-8 size-9 -rotate-12 text-pink-deep sm:size-11"
            centerClassName="fill-butter"
          />
          {heroPick ? (
            <div className="absolute -bottom-5 end-2 w-[13.5rem] rounded-[1.4rem] border border-white/70 bg-cream/95 p-2.5 shadow-soft backdrop-blur-md sm:end-3 sm:w-[15rem]">
              <div className="flex items-center gap-3">
                <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-pink sm:size-14">
                  <Image
                    src={heroPick.images[0]}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.58rem] font-medium text-plum/45">
                    {heroPick.badge ?? "الأكثر طلبًا"}
                  </p>
                  <p className="mt-0.5 truncate text-[0.82rem] font-semibold text-plum">
                    {heroPick.name}
                  </p>
                  <p className="mt-0.5 text-[0.7rem] font-medium text-plum/65">
                    {formatPrice(heroPick.price)}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
