export function ExplorerSkeleton() {
  return (
    <div className="pb-16 pt-6 md:pb-24" aria-hidden="true">
      <div className="h-12 w-full animate-pulse rounded-full bg-white/70" />
      <div className="mt-4 flex gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-8 w-20 animate-pulse rounded-full bg-white/60"
          />
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <div className="h-4 w-24 animate-pulse rounded-full bg-white/60" />
        <div className="h-10 w-40 animate-pulse rounded-full bg-white/60" />
      </div>
      <div className="mt-6 flex gap-8">
        <div className="hidden w-60 shrink-0 lg:block">
          <div className="h-80 animate-pulse rounded-[1.5rem] bg-white/55" />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <div className="aspect-[4/5] animate-pulse rounded-[1.35rem] bg-white/60" />
              <div className="h-3 w-2/3 animate-pulse rounded-full bg-white/60" />
              <div className="h-3 w-1/3 animate-pulse rounded-full bg-white/60" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
