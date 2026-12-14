import { Container } from "@/components/ui/container";

export default function AdminCategoriesLoading() {
  return (
    <div className="min-h-screen bg-cream pb-16">
      <Container className="py-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="h-3 w-32 animate-pulse rounded-full bg-white/70" />
            <div className="h-8 w-40 animate-pulse rounded-full bg-white/80" />
            <div className="h-4 w-80 max-w-full animate-pulse rounded-full bg-white/60" />
          </div>
          <div className="flex gap-2">
            <div className="h-11 w-32 animate-pulse rounded-full bg-white/70" />
            <div className="h-11 w-32 animate-pulse rounded-full bg-white/80" />
          </div>
        </div>

        <div className="mt-6 h-20 animate-pulse rounded-[1.5rem] border border-line bg-white/60" />

        <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-line bg-white/60">
          <div className="h-12 animate-pulse border-b border-line bg-white/70" />
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-b border-line/60 px-4 py-3 last:border-0"
            >
              <div className="size-12 animate-pulse rounded-xl bg-pink/40" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 animate-pulse rounded-full bg-white/80" />
                <div className="h-2.5 w-1/5 animate-pulse rounded-full bg-white/60" />
              </div>
              <div className="hidden h-3 w-20 animate-pulse rounded-full bg-white/60 sm:block" />
              <div className="hidden h-3 w-16 animate-pulse rounded-full bg-white/60 sm:block" />
              <div className="h-8 w-20 animate-pulse rounded-full bg-white/70" />
            </div>
          ))}
        </div>
        <p className="sr-only">بنجهز الفئات…</p>
      </Container>
    </div>
  );
}
