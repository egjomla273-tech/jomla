import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  action?: {
    label: string;
    href: string;
  };
  align?: "start" | "center";
  className?: string;
  titleId?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "start",
  className,
  titleId,
}: SectionHeadingProps) {
  const centered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        centered && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", centered && "mx-auto")}>
        <p
          className={cn(
            "type-eyebrow mb-3 flex items-center gap-2.5",
            centered && "justify-center",
          )}
        >
          <span className="h-px w-6 bg-plum/25" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 id={titleId} className="type-h2 text-balance text-plum">
          {title}
        </h2>
        {description ? (
          <p className="type-lead mt-4 max-w-xl">{description}</p>
        ) : null}
      </div>

      {action ? (
        <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
          <Link
            href={action.href}
            target={action.href.startsWith("http") ? "_blank" : undefined}
            rel={
              action.href.startsWith("http") ? "noreferrer noopener" : undefined
            }
          >
            {action.label}
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
