import Image from "next/image";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/section-heading";
import { Container } from "@/components/ui/container";

const desktopSpans = [
  "col-span-5 row-span-2",
  "col-span-4",
  "col-span-3",
  "col-span-3",
  "col-span-4",
];

const mobileSizes = [
  "h-[23rem] w-[78vw]",
  "h-[19rem] w-[62vw]",
  "h-[21rem] w-[68vw]",
  "h-[19rem] w-[60vw]",
  "h-[23rem] w-[74vw]",
];

const galleryImages = [
  {
    id: "beauty-moment",
    src: "/images/gallery-1.jpg",
    alt: "تفاصيل مكياج ناعم بألوان وردية بيتحط على البشرة",
    caption: "لمسة وردية تبدئي بيها يومك",
  },
  {
    id: "white-dress",
    src: "/images/gallery-2.jpg",
    alt: "فتاة بفستان أبيض دانتيل على سلالم بيضاء",
    caption: "خفة الصيف على طريقتنا",
  },
  {
    id: "soft-wardrobe",
    src: "/images/gallery-3.jpg",
    alt: "ملابس ناعمة بألوان كريمية معلقة على حامل",
    caption: "ألوان بتحبي ترجعي لها",
  },
  {
    id: "pink-rose",
    src: "/images/gallery-rose.jpg",
    alt: "وردية وردية ناعمة في مزهرية زجاجية",
    caption: "تفاصيل صغيرة، شعور كبير",
  },
  {
    id: "warm-glow",
    src: "/images/gallery-5.jpg",
    alt: "بورتريه دافئ لفتاة بشعر أحمر وإطلالة ناعمة",
    caption: "جمالك… بجُملة",
  },
];

export function GallerySection() {
  const [featured, ...rest] = galleryImages;

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-title"
      className="scroll-mt-24 bg-white py-16 md:py-24"
    >
      <Container>
        <Reveal>
          <SectionHeading
            titleId="gallery-title"
            eyebrow="من عالم جُملة"
            title="لقطات من أيامنا الوردية"
            description="تفاصيل ناعمة، لحظات صغيرة، وإلهام لحياتك اليومية."
            action={{
              label: "تابعينا على إنستغرام",
              href: "https://www.instagram.com/",
            }}
          />
        </Reveal>

        <div className="mt-10 hidden grid-cols-12 grid-rows-[1.15fr_1fr] gap-4 md:grid md:h-[35rem] lg:h-[40rem]">
          {featured ? (
            <Reveal className={cn("h-full", desktopSpans[0])} y={20}>
              <figure className="group relative h-full overflow-hidden rounded-[1.75rem] bg-pink">
                <Image
                  src={featured.src}
                  alt={featured.alt}
                  fill
                  sizes="(max-width: 1023px) 42vw, 40vw"
                  className="object-cover transition-transform duration-700 ease-silk group-hover:scale-[1.04]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-plum/55 via-plum/5 to-transparent"
                  aria-hidden="true"
                />
                <figcaption className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/60 bg-cream/92 p-4 backdrop-blur-md">
                  <p className="type-eyebrow">لقطة اليوم</p>
                  <p className="mt-1 text-lg font-semibold leading-snug text-plum">
                    الجمال في التفاصيل الصغيرة.
                  </p>
                </figcaption>
                <span className="absolute start-4 top-4 grid size-8 place-items-center rounded-full border border-white/30 bg-plum/15 text-cream backdrop-blur-md">
                  <Camera className="size-3.5" aria-hidden="true" />
                </span>
              </figure>
            </Reveal>
          ) : null}

          {rest.map((image, index) => (
            <Reveal
              key={image.id}
              className={cn("h-full", desktopSpans[index + 1])}
              delay={index * 0.06}
              y={20}
            >
              <figure className="group relative h-full overflow-hidden rounded-[1.75rem] bg-pink">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 1023px) 30vw, 28vw"
                  className="object-cover transition-transform duration-700 ease-silk group-hover:scale-[1.04]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-plum/55 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <figcaption className="absolute inset-x-4 bottom-3 translate-y-2 text-xs font-medium text-cream opacity-0 transition-all duration-500 ease-silk group-hover:translate-y-0 group-hover:opacity-100">
                  {image.caption}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <div className="scroll-ps-5 -mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 scrollbar-none sm:scroll-ps-8 sm:-mx-8 sm:px-8 md:hidden">
          {galleryImages.map((image, index) => (
            <figure
              key={image.id}
              className={cn(
                "relative shrink-0 snap-start overflow-hidden rounded-[1.5rem] bg-pink",
                mobileSizes[index],
              )}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="78vw"
                className="object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-plum/60 via-transparent to-transparent"
                aria-hidden="true"
              />
              <figcaption className="absolute inset-x-3 bottom-3 text-[0.7rem] font-medium text-cream">
                {image.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
}
