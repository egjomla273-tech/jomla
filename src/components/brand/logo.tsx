import Link from "next/link";
import { cn } from "@/lib/utils";

function FlowerMark({
  className,
  centerClassName,
}: {
  className?: string;
  centerClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-6", className)}
      aria-hidden="true"
      fill="none"
    >
      <g fill="currentColor">
        <ellipse cx="16" cy="7.4" rx="4.1" ry="6.3" />
        <ellipse cx="16" cy="7.4" rx="4.1" ry="6.3" transform="rotate(72 16 16)" />
        <ellipse cx="16" cy="7.4" rx="4.1" ry="6.3" transform="rotate(144 16 16)" />
        <ellipse cx="16" cy="7.4" rx="4.1" ry="6.3" transform="rotate(216 16 16)" />
        <ellipse cx="16" cy="7.4" rx="4.1" ry="6.3" transform="rotate(288 16 16)" />
      </g>
      <circle cx="16" cy="16" r="3.1" className={centerClassName} />
    </svg>
  );
}

type LogoProps = {
  variant?: "default" | "inverse";
  className?: string;
  href?: string;
};

export function Logo({ variant = "default", className, href = "/" }: LogoProps) {
  const inverse = variant === "inverse";

  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum",
        inverse && "focus-visible:outline-cream",
        className,
      )}
    >
      <span
        className={cn(
          "grid size-10 place-items-center rounded-full transition-transform duration-500 ease-silk group-hover:-rotate-12",
          inverse ? "bg-cream text-plum" : "bg-plum text-cream",
        )}
      >
        <FlowerMark
          className="size-[1.35rem]"
          centerClassName={inverse ? "fill-pink" : "fill-pink"}
        />
      </span>
      <span className="flex flex-col items-start leading-none">
        <span
          className={cn(
            "text-[1.6rem] font-semibold leading-none",
            inverse ? "text-cream" : "text-plum",
          )}
        >
          جُملة
        </span>
        <span
          className={cn(
            "mt-1 text-[0.48rem] font-semibold tracking-[0.34em]",
            inverse ? "text-cream/75" : "text-plum/75",
          )}
        >
          JOMLA
        </span>
      </span>
    </Link>
  );
}

export { FlowerMark };
