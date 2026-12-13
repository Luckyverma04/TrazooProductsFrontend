export function LoadingIndicator({ catalog = false }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-[9999]">
      <div className="route-progress" />
      {catalog ? (
        <div className="mx-auto mt-3 w-fit rounded-full border border-orange-100 bg-white px-4 py-2 text-xs font-semibold text-orange-900 shadow-sm">
          Loading products…
        </div>
      ) : <span className="sr-only">Loading page</span>}
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <>
      <LoadingIndicator catalog />
      <div aria-hidden="true" className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-3 xl:grid-cols-4 motion-safe:animate-pulse">
        {Array.from({ length: 20 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="aspect-square bg-[#f1ece2]" />
            <div className="flex min-h-[18rem] flex-col gap-3 p-3.5 sm:p-4">
              <div className="h-3 w-1/2 rounded bg-orange-100" />
              <div className="h-10 rounded bg-stone-100" />
              <div className="h-5 w-2/3 rounded bg-stone-200" />
              <div className="mt-auto h-7 rounded-lg bg-stone-100" />
              <div className="grid gap-2">
                <div className="h-10 rounded-lg border border-stone-200" />
                <div className="h-10 rounded-lg bg-stone-200" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FFFDF9]">
      <div className="h-[77px] border-b bg-white md:h-[83px]" />
      <div className="border-b px-4 py-5 sm:py-6 md:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-5 lg:grid-cols-[1.12fr_1fr] lg:gap-8">
          <div className="space-y-5 py-6">
            <div className="h-4 w-32 rounded bg-stone-200" />
            <div className="h-24 w-5/6 rounded-xl bg-stone-200" />
            <div className="h-20 rounded-xl bg-stone-100" />
          </div>
          <div className="my-7 h-[385px] rounded-2xl bg-stone-200 sm:h-[405px] lg:h-[412px]" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pt-5 md:px-8">
        <div className="mb-9 h-20 rounded-xl bg-stone-100" />
        <div className="grid gap-8 md:grid-cols-[235px_1fr] lg:gap-10">
          <div className="hidden h-96 rounded-xl bg-stone-100 md:block" />
          <CatalogSkeleton />
        </div>
      </div>
    </div>
  );
}
