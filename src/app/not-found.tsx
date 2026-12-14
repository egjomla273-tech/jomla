import Link from "next/link";
import { ArrowLeft, Flower2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <section aria-labelledby="not-found-title" className="py-20 md:py-28">
      <Container className="max-w-2xl text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-pink text-plum">
          <Flower2 className="size-7" strokeWidth={1.6} aria-hidden="true" />
        </span>

        <p className="type-eyebrow mt-6">٤٠٤</p>
        <h1 id="not-found-title" className="type-h2 mt-2 text-balance text-plum">
          الصفحة اللي بتدوري عليها ملقيناهاش
        </h1>
        <p className="type-lead mx-auto mt-4 max-w-md">
          يمكن الرابط قديم، أو الصفحة اتنقلت مكان تاني. خلينا نرجّعك لعالم جُملة.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/">
              رجوع للرئيسية
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/#best-sellers">تصفحي الأكثر مبيعًا</Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}
