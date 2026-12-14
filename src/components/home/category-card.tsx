import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import type { Category } from "@/types";

type CategoryCardProps = {
  category: Category;
};

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      href={category.href}
      className="group relative block aspect-[3/4] overflow-hidden rounded-[1.5rem] bg-pink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum sm:aspect-[4/5] sm:rounded-[1.75rem]"
    >
      <Image
        src={category.image}
        alt={category.alt}
        fill
        sizes="(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 25vw"
        className="object-cover transition-transform duration-700 ease-silk group-hover:scale-[1.06]"
      />

      <div
        className="absolute inset-0 bg-gradient-to-t from-plum/80 via-plum/15 to-transparent"
        aria-hidden="true"
      />

      <span className="absolute start-3 top-3 rounded-full border border-white/30 bg-plum/35 px-2.5 py-1 text-[0.6rem] font-medium text-cream backdrop-blur-md">
        {formatNumber(category.productCount)} منتج
      </span>

      <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-cream sm:text-xl">
            {category.name}
          </h3>
          <p className="mt-0.5 hidden text-[0.68rem] text-cream/65 sm:block">
            {category.description}
          </p>
        </div>

        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/25 bg-white/15 text-cream backdrop-blur-md transition-all duration-300 ease-silk group-hover:bg-cream group-hover:text-plum sm:size-10">
          <ArrowLeft className="size-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
