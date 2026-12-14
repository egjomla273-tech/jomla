import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SocialLinks } from "@/components/layout/social-links";
import { InstallButton } from "@/components/pwa/InstallButton";
import { Container } from "@/components/ui/container";
import { contactDetails, footerColumns } from "@/data/site";
import { formatNumber } from "@/lib/utils";

export function SiteFooter() {
  const year = formatNumber(2026);

  return (
    <footer className="bg-plum text-cream">
      <Container className="py-14 md:py-20">
        <div>
          <Logo variant="inverse" />
          <p className="mt-5 max-w-sm text-sm leading-[1.95] text-cream/70">
            جُملة — مساحة صغيرة لكل التفاصيل اللي بتحبيها. ميك أب، إكسسوارات،
            وعناية، بذوق ناعم يشبهك.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <p className="text-[0.68rem] text-cream/65">تابعينا</p>
            <span className="h-px w-6 bg-cream/15" aria-hidden="true" />
            <SocialLinks variant="inverse" />
          </div>
        </div>

        <div className="my-10 h-px bg-cream/10" />

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-5">
          {footerColumns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-[0.7rem] font-semibold text-cream/65">
                {column.title}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[0.78rem] text-cream/70 transition-colors duration-300 hover:text-butter"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2">
            <h2 className="text-[0.7rem] font-semibold text-cream/65">
              تواصلي معنا
            </h2>
            <ul className="mt-4 space-y-3 text-[0.78rem] text-cream/70">
              <li>
                <a
                  href={`mailto:${contactDetails.email}`}
                  className="flex items-center gap-2.5 transition-colors hover:text-butter"
                >
                  <Mail className="size-3.5 text-cream/40" aria-hidden="true" />
                  {contactDetails.email}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${contactDetails.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-2.5 transition-colors hover:text-butter"
                >
                  <Phone className="size-3.5 shrink-0 text-cream/40" aria-hidden="true" />
                  <span dir="ltr">{contactDetails.phone}</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="size-3.5 text-cream/40" aria-hidden="true" />
                {contactDetails.location}
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="size-3.5 text-cream/40" aria-hidden="true" />
                {contactDetails.hours}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-cream/10 pt-6 text-[0.65rem] text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} جُملة. جميع الحقوق محفوظة.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="transition-colors hover:text-cream">
              سياسة الخصوصية
            </Link>
            <Link href="/terms" className="transition-colors hover:text-cream">
              الشروط والأحكام
            </Link>
            <Link href="/orders/track" className="transition-colors hover:text-cream">
              تتبع الطلب
            </Link>
            <InstallButton variant="footer" />
            <span className="flex items-center gap-1.5">
              صُنع بحب
              <span aria-hidden="true">🤍</span>
            </span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
