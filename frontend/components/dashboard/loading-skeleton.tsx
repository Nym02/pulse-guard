export function Skeleton({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-lg bg-[#e6ece7] motion-safe:animate-pulse dark:bg-[#314539] ${className}`}
    />
  );
}

export function MonitorRowsSkeleton({
  history = false,
}: {
  history?: boolean;
}) {
  return (
    <div
      role="status"
      className="divide-y divide-slate-100 dark:divide-[#2a3a31]"
    >
      <span className="sr-only">
        {history ? "Loading recent checks" : "Loading monitors"}
      </span>
      {Array.from({ length: 4 }, (_, index) =>
        history ? (
          <div
            key={index}
            className="grid grid-cols-4 items-center gap-3 px-5 py-4"
          >
            <Skeleton className="h-6 w-14 max-w-full rounded-full" />
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-full max-w-36" />
          </div>
        ) : (
          <div
            key={index}
            className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className={index % 2 ? "h-4 w-24" : "h-4 w-36"} />
                <Skeleton className="h-3 w-44" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-3 w-44" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
        ),
      )}
    </div>
  );
}

export function DashboardSkeleton({ details = false }: { details?: boolean }) {
  const panel =
    "rounded-2xl border border-[#e3ebe3] bg-white dark:border-[#2a3a31] dark:bg-[#18271f]";
  return (
    <div>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-9 w-60" />
          <Skeleton className="h-4 w-56 sm:w-80" />
        </div>
        <Skeleton className="h-11 w-36 rounded-xl" />
      </div>
      <div
        className={
          details
            ? "mt-9 grid gap-3 sm:grid-cols-3"
            : "mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4"
        }
      >
        {Array.from({ length: details ? 3 : 4 }, (_, index) => (
          <div key={index} className={`${panel} p-5`}>
            <Skeleton className="h-4 w-24 max-w-full" />
            <Skeleton className={details ? "mt-4 h-7 w-32" : "mt-5 h-9 w-12"} />
          </div>
        ))}
      </div>
      <div className={`${panel} mt-9`}>
        <div className="space-y-2 border-b border-slate-100 p-5 dark:border-[#2a3a31]">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-3/4 max-w-sm" />
        </div>
        <MonitorRowsSkeleton history={details} />
      </div>
    </div>
  );
}
