"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function StorefrontError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Storefront error", error);
  }, [error]);

  return (
    <section className="py-20 md:py-28">
      <Container className="max-w-2xl text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-pink text-plum">
          <Sparkles className="size-7" strokeWidth={1.6} aria-hidden="true" />
        </span>

        <p className="type-eyebrow mt-6">حصل خطأ مش متوقع</p>
        <h1 className="type-h2 mt-2 text-balance text-plum">
          معرفناش نحمّل الصفحة دي
        </h1>
        <p className="type-lead mx-auto mt-4 max-w-md">
          يمكن المشكلة مؤقتة. جرّبي تحاولي تاني، أو ارجعي للصفحة الرئيسية
          وكمّلي تسوقك.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" size="lg" onClick={reset}>
            <RefreshCw aria-hidden="true" />
            حاولي تاني
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">
              رجوع للرئيسية
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}
