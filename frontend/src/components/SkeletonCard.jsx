export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="h-4 w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-2 h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="h-10 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="mt-4 h-10 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}
