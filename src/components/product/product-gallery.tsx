"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn, isExternalImageUrl } from "@/lib/utils";

type ProductGalleryProps = {
  images: string[];
  alt: string;
  productName: string;
  discountBadge?: string | null;
  customBadge?: string | null;
  soldOut?: boolean;
};

export function ProductGallery({
  images,
  alt,
  productName,
  discountBadge,
  customBadge,
  soldOut = false,
}: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const activeImage = images[active] ?? images[0];

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-[1.75rem] bg-pink/40 sm:rounded-[2rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeImage}
            initial={reduceMotion ? false : { opacity: 0, scale: 1.015 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={activeImage}
              alt={`${alt} — صورة ${active + 1}`}
              fill
              priority
              unoptimized={isExternalImageUrl(activeImage)}
              sizes="(max-width: 1023px) 92vw, 48vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>

        <div className="absolute inset-x-4 top-4 z-[2] flex flex-col items-start gap-1.5">
          {discountBadge ? <Badge variant="default">{discountBadge}</Badge> : null}
          {customBadge ? <Badge variant="butter">{customBadge}</Badge> : null}
        </div>

        {soldOut ? (
          <div className="absolute inset-0 z-[1] grid place-items-center bg-cream/50 backdrop-blur-[1px]">
            <span className="rounded-full bg-plum px-5 py-2.5 text-sm font-semibold text-cream">
              خلصت الكمية
            </span>
          </div>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="scrollbar-none flex gap-2 overflow-x-auto sm:w-[5.25rem] sm:shrink-0 sm:flex-col sm:overflow-visible">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`صورة ${index + 1} من ${productName}`}
              aria-pressed={active === index}
              className={cn(
                "relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-pink/40 transition-all duration-300 sm:w-full",
                active === index
                  ? "border-plum"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image
                src={image}
                alt=""
                fill
                sizes="84px"
                unoptimized={isExternalImageUrl(image)}
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
