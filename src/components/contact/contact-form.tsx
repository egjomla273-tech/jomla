"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import {
  buildContactWhatsAppUrl,
  contactSchema,
  type ContactValues,
} from "@/lib/contact";

export function ContactForm() {
  const { notify } = useStore();
  const [submitted, setSubmitted] = useState<ContactValues | null>(null);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
    },
  });

  async function onSubmit(values: ContactValues) {
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        whatsapp?: string | null;
      };

      if (!response.ok) {
        notify(body.error ?? "معرفناش نبعت الرسالة. جرّبي تاني.", "error");
        return;
      }

      setSubmitted(values);
      setWhatsapp(body.whatsapp ?? null);
      reset();
      notify("وصلتنا رسالتك، هنرد عليك في أقرب وقت.");
    } catch {
      notify("معرفناش نبعت الرسالة. اتأكدي من الاتصال.", "error");
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center rounded-[1.75rem] border border-line bg-white/70 px-6 py-14 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-sage/35 text-plum">
          <CheckCircle2 className="size-7" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-plum">
          وصلتنا رسالتك
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          شكرًا لتواصلك مع جُملة. بنراجع رسالتك وهنرد عليك في أقرب وقت في أيام
          العمل.
        </p>

        {whatsapp ? (
          <Button asChild variant="butter" className="mt-6">
            <a
              href={buildContactWhatsAppUrl(whatsapp, submitted)}
              target="_blank"
              rel="noreferrer"
            >
              إرسال نسخة عبر واتساب
            </a>
          </Button>
        ) : null}

        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => {
            setSubmitted(null);
            setWhatsapp(null);
          }}
        >
          ابعتيلنا رسالة تانية
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () =>
        notify("اتأكدي من الحقول المطلوبة في الرسالة", "error"),
      )}
      className="rounded-[1.75rem] border border-line bg-white/70 p-5 sm:p-6"
      noValidate
    >
      <h2 className="text-lg font-semibold text-plum">ابعتيلنا رسالة</h2>
      <p className="mt-1 text-xs text-muted">
        اكتبي بياناتك، وهنرد عليك في أسرع وقت.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <ContactField
          label="الاسم"
          htmlFor="contact-name"
          error={errors.name?.message}
        >
          <Input
            id="contact-name"
            autoComplete="name"
            placeholder="اسمك"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </ContactField>

        <ContactField
          label="البريد الإلكتروني"
          htmlFor="contact-email"
          error={errors.email?.message}
        >
          <Input
            id="contact-email"
            type="email"
            autoComplete="email"
            dir="ltr"
            placeholder="you@example.com"
            className="text-start"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </ContactField>

        <ContactField
          label="رقم الهاتف (اختياري)"
          htmlFor="contact-phone"
          error={errors.phone?.message}
        >
          <Input
            id="contact-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="01xxxxxxxxx"
            className="text-start"
            {...register("phone")}
          />
        </ContactField>

        <ContactField
          label="الموضوع"
          htmlFor="contact-subject"
          error={errors.subject?.message}
        >
          <Input
            id="contact-subject"
            placeholder="استفسار عن طلب، منتج…"
            aria-invalid={Boolean(errors.subject)}
            {...register("subject")}
          />
        </ContactField>

        <ContactField
          label="رسالتك"
          htmlFor="contact-message"
          error={errors.message?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="contact-message"
            placeholder="اكتبي تفاصيل رسالتك هنا…"
            aria-invalid={Boolean(errors.message)}
            {...register("message")}
          />
        </ContactField>
      </div>

      <Button type="submit" className="mt-5" disabled={isSubmitting}>
        {isSubmitting ? "بنبعت…" : "إرسال الرسالة"}
        {!isSubmitting ? <Send aria-hidden="true" /> : null}
      </Button>
    </form>
  );
}

function ContactField({
  label,
  htmlFor,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[0.72rem] font-medium text-plum"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          role="alert"
          className="mt-1.5 text-[0.66rem] font-medium text-[#a34a5f]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
