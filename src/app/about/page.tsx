import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  HeartHandshake,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { aboutContent } from "@/data/pages";

export const metadata: Metadata = {
  title: "عن جُملة",
  description: aboutContent.description,
};

const valueIcons = [Sparkles, HeartHandshake, MessageCircle];

export default function AboutPage() {
  return (
    <>
      <StorePageHeader
        eyebrow={aboutContent.eyebrow}
        title={aboutContent.title}
        description={aboutContent.description}
        breadcrumbs={[{ label: "عن جُملة" }]}
        actions={
          <Button asChild>
            <Link href="/shop">
              تسوقي دلوقتي
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <Container className="py-12 md:py-20">
        <div className="grid items-center gap-9 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
          <Reveal>
            <div>
              <p className="type-eyebrow flex items-center gap-2.5">
                <span className="h-px w-6 bg-plum/25" aria-hidden="true" />
                قصتنا
              </p>
              <h2 className="type-h2 mt-3 text-balance text-plum">
                بدأنا من فكرة صغيرة،
                <br />
                وكبرنا مع تفاصيلك
              </h2>
              {aboutContent.story.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-4 text-sm leading-[2] text-muted first:mt-5 sm:text-[0.95rem]"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                className="absolute -inset-x-3 bottom-6 top-5 rounded-[2.5rem] bg-pink/55"
                aria-hidden="true"
              />
              <div className="relative h-[23rem] overflow-hidden rounded-[2rem] border-4 border-white/60 bg-pink shadow-soft sm:h-[27rem]">
                <Image
                  src={aboutContent.image}
                  alt={aboutContent.imageAlt}
                  fill
                  sizes="(max-width: 1023px) 90vw, 44vw"
                  className="object-cover"
                />
              </div>

              <div className="absolute -bottom-4 -start-2 hidden h-32 w-24 overflow-hidden rounded-2xl border-4 border-cream bg-pink shadow-lift sm:block">
                <Image
                  src={aboutContent.secondaryImage}
                  alt={aboutContent.secondaryImageAlt}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {aboutContent.values.map((value, index) => {
            const Icon = valueIcons[index] ?? Sparkles;
            return (
              <Reveal key={value.title} delay={index * 0.07} y={18}>
                <article className="h-full rounded-[1.5rem] border border-line bg-white/65 p-5">
                  <span className="grid size-10 place-items-center rounded-full bg-pink/60 text-plum">
                    <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-plum">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-xs leading-[1.9] text-muted">
                    {value.description}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 rounded-[1.75rem] bg-plum px-5 py-7 text-cream sm:grid-cols-4 sm:gap-6 sm:px-8 sm:py-9">
          {aboutContent.stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-2xl font-semibold text-butter sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-[0.65rem] text-cream/65 sm:text-xs">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[1.75rem] bg-pink/40 px-6 py-7 sm:flex-row">
          <div className="text-center sm:text-start">
            <p className="text-lg font-semibold text-plum">
              جاهزة تبدأي بتفصيلة صغيرة؟
            </p>
            <p className="mt-1 text-xs text-muted">
              مختاراتنا مستنياك، وكل قطعة لها حكاية.
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/shop">
              تصفحي المتجر
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
