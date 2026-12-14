import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { StorePageHeader } from "@/components/store/store-page-header";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { contactContent } from "@/data/pages";
import { contactDetails } from "@/data/site";

export const metadata: Metadata = {
  title: "تواصلي معنا",
  description: contactContent.description,
};

const channelIcons = [Mail, Phone, MapPin, Clock];

export default function ContactPage() {
  return (
    <>
      <StorePageHeader
        eyebrow={contactContent.eyebrow}
        title={contactContent.title}
        description={contactContent.description}
        breadcrumbs={[{ label: "تواصلي معنا" }]}
        tone="pink"
      />

      <Container className="py-10 md:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_21rem]">
          <ContactForm />

          <aside className="space-y-4">
            <div className="rounded-[1.75rem] border border-line bg-white/70 p-5">
              <h2 className="text-base font-semibold text-plum">
                قنوات التواصل
              </h2>
              <ul className="mt-4 space-y-4">
                {contactContent.channels.map((channel, index) => {
                  const Icon = channelIcons[index] ?? Mail;
                  const content = (
                    <>
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-pink/60 text-plum">
                        <Icon className="size-3.5" strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[0.62rem] text-muted">
                          {channel.title}
                        </span>
                        <span className="mt-0.5 block break-words text-xs font-medium text-plum">
                          {channel.value}
                        </span>
                        <span className="mt-0.5 block text-[0.6rem] text-muted">
                          {channel.description}
                        </span>
                      </span>
                    </>
                  );

                  return (
                    <li key={channel.title}>
                      {"href" in channel && channel.href ? (
                        <a
                          href={channel.href}
                          className="flex items-start gap-2.5 transition-opacity hover:opacity-80"
                        >
                          {content}
                        </a>
                      ) : (
                        <div className="flex items-start gap-2.5">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-[1.75rem] bg-plum p-5 text-cream">
              <p className="type-eyebrow text-cream/55">قبل ما تبعتيلنا</p>
              <p className="mt-2 text-sm leading-relaxed text-cream/75">
                لو استفسارك عن طلب موجود، ضيفي رقم الطلب في الرسالة وهنساعدك
                أسرع.
              </p>
              <Button asChild variant="butter" size="sm" className="mt-4">
                <Link href="/orders/track">
                  تابعي طلبك
                  <ArrowLeft aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </aside>
        </div>

        <section
          aria-labelledby="contact-faq-title"
          className="mt-10 rounded-[1.75rem] border border-line bg-white/60 p-5 sm:p-7"
        >
          <p className="type-eyebrow">أسئلة سريعة</p>
          <h2
            id="contact-faq-title"
            className="mt-2 text-xl font-semibold text-plum"
          >
            يمكن نجاوبك من هنا
          </h2>

          <div className="mt-4 divide-y divide-line">
            {contactContent.faqs.map((faq) => (
              <details key={faq.question} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-plum">
                  {faq.question}
                  <span className="text-lg leading-none text-plum/40 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 pe-4 text-xs leading-[1.9] text-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>

          <p className="mt-4 text-[0.62rem] text-muted">
            أو ابعتيلنا مباشرة على{" "}
            <a
              href={`mailto:${contactDetails.email}`}
              className="text-plum underline underline-offset-4"
            >
              {contactDetails.email}
            </a>
          </p>
        </section>
      </Container>
    </>
  );
}
