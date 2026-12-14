"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";

export default function AdminProductsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-10">
        <div className="flex flex-col items-center rounded-[1.75rem] border border-line bg-white/70 px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-pink/70 text-plum">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-xl font-bold text-plum">
            معرفناش نحمّل المنتجات
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            حصل خطأ وإحنا بنقرأ بيانات المنتجات. جرّبي تاني، ولو المشكلة لسه
            موجودة اتأكدي من اتصال قاعدة البيانات.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={reset}>
              جرّبي تاني
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/products">الرجوع للمنتجات</Link>
            </Button>
          </div>
        </div>
      </Container>
    </div>
  );
}
