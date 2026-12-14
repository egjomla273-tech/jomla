import Link from "next/link";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Container } from "@/components/ui/container";
import { contactDetails } from "@/data/site";
import { policyLinks, type PolicyPageContent } from "@/data/pages";
import { cn } from "@/lib/utils";

type PolicyPageProps = {
  content: PolicyPageContent;
  currentHref: string;
};

export function PolicyPage({ content, currentHref }: PolicyPageProps) {
  return (
    <>
      <StorePageHeader
        eyebrow={content.eyebrow}
        title={content.title}
        description={content.description}
        breadcrumbs={[{ label: content.title }]}
        tone="white"
      />

      <Container className="py-10 md:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_19rem] lg:gap-10">
          <article className="rounded-[1.75rem] border border-line bg-white/70 p-5 sm:p-7 md:p-9">
            <p className="text-[0.65rem] text-muted">{content.lastUpdated}</p>

            {content.intro ? (
              <p className="mt-4 rounded-2xl bg-cream/80 px-4 py-3 text-sm leading-[1.95] text-plum/80">
                {content.intro}
              </p>
            ) : null}

            <div className="mt-8 space-y-8">
              {content.sections.map((section, index) => (
                <section key={section.title} aria-labelledby={`section-${index}`}>
                  <h2
                    id={`section-${index}`}
                    className="flex items-center gap-2.5 text-lg font-semibold text-plum"
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-pink/70 text-[0.62rem] font-bold text-plum">
                      {index + 1}
                    </span>
                    {section.title}
                  </h2>

                  {section.paragraphs?.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="mt-3 text-sm leading-[2] text-muted"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {section.bullets ? (
                    <ul className="mt-3 space-y-2">
                      {section.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2.5 text-sm leading-[1.9] text-muted"
                        >
                          <span
                            className="mt-2.5 size-1.5 shrink-0 rounded-full bg-plum/30"
                            aria-hidden="true"
                          />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
            </div>

            <p className="mt-9 rounded-xl bg-butter/30 px-4 py-3 text-[0.65rem] leading-relaxed text-plum/70">
              الصفحة دي إرشادية ضمن المرحلة التجريبية الحالية. هنراجع النصوص
              النهائية ونربطها بمعلومات المتجر الرسمية قبل الإطلاق.
            </p>
          </article>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-[1.5rem] border border-line bg-white/70 p-5">
              <p className="type-eyebrow">محتاجة مساعدة؟</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                فريق جُملة موجود لأي سؤال عن طلبك أو سياستنا.
              </p>
              <div className="mt-4 space-y-2.5">
                <a
                  href={`mailto:${contactDetails.email}`}
                  className="flex items-center gap-2 text-xs text-plum transition-colors hover:text-plum/70"
                >
                  <Mail className="size-3.5 text-plum/45" aria-hidden="true" />
                  {contactDetails.email}
                </a>
                <a
                  href={`tel:${contactDetails.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-2 text-xs text-plum transition-colors hover:text-plum/70"
                >
                  <Phone className="size-3.5 text-plum/45" aria-hidden="true" />
                  <span dir="ltr">{contactDetails.phone}</span>
                </a>
              </div>
              <Link
                href="/contact"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-plum underline-offset-4 hover:underline"
              >
                صفحة التواصل
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <nav
              aria-label="صفحات المعلومات"
              className="rounded-[1.5rem] border border-line bg-white/55 p-5"
            >
              <p className="type-eyebrow mb-3">صفحات أخرى</p>
              <ul className="space-y-1">
                {policyLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors",
                        currentHref === link.href
                          ? "bg-plum text-cream"
                          : "text-plum/75 hover:bg-white",
                      )}
                    >
                      {link.label}
                      <ArrowLeft className="size-3 opacity-50" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </Container>
    </>
  );
}
