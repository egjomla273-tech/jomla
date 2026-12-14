import { Breadcrumbs, type Breadcrumb } from "@/components/store/breadcrumbs";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

type StorePageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: Breadcrumb[];
  align?: "start" | "center";
  tone?: "cream" | "pink" | "white";
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  titleId?: string;
};

export function StorePageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  align = "start",
  tone = "cream",
  actions,
  children,
  className,
  titleId = "page-title",
}: StorePageHeaderProps) {
  const centered = align === "center";

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "relative overflow-hidden border-b border-line/60",
        tone === "cream" && "bg-cream",
        tone === "pink" && "bg-pink/50",
        tone === "white" && "bg-white",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -start-24 -top-24 size-64 rounded-full bg-lavender/25 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -end-16 top-10 size-48 rounded-full bg-pink/50 blur-2xl"
        aria-hidden="true"
      />

      <Container className="relative pb-9 pt-6 md:pb-12 md:pt-8">
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}

        <div
          className={cn(
            "mt-5 flex flex-col gap-5 md:mt-7 md:flex-row md:items-end md:justify-between",
            centered && "items-center text-center md:flex-col md:items-center",
          )}
        >
          <div className={cn("max-w-2xl", centered && "mx-auto")}>
            {eyebrow ? (
              <p
                className={cn(
                  "type-eyebrow mb-2.5 flex items-center gap-2.5",
                  centered && "justify-center",
                )}
              >
                <span className="h-px w-6 bg-plum/25" aria-hidden="true" />
                {eyebrow}
              </p>
            ) : null}
            <h1
              id={titleId}
              className="type-h2 text-balance text-plum"
            >
              {title}
            </h1>
            {description ? (
              <p className="type-lead mt-3 max-w-xl text-sm sm:text-base">
                {description}
              </p>
            ) : null}
          </div>

          {actions ? (
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              {actions}
            </div>
          ) : null}
        </div>

        {children}
      </Container>
    </section>
  );
}
