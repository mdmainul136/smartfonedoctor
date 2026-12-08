/**
 * Shown the instant an admin clicks a menu link, while the next page loads.
 * The sidebar and top bar (layout) stay on screen; only the content swaps.
 * It also lets Next.js prefetch each menu link up to this point, so
 * navigation starts before the click.
 */
export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-1 w-full px-4 sm:px-6 py-5 flex flex-col gap-5"
    >
      <span className="sr-only">Loading…</span>

      <div className="flex flex-col gap-2" aria-hidden="true">
        <div className="h-[22px] w-48 rounded-[6px] bg-[#ececec] animate-pulse" />
        <div className="h-[14px] w-72 max-w-full rounded-[6px] bg-[#f0f0f0] animate-pulse" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[78px] rounded-[8px] border border-[#e8e8e8] bg-white p-3.5 flex flex-col gap-2.5"
          >
            <div className="h-[12px] w-20 rounded bg-[#f0f0f0] animate-pulse" />
            <div className="h-[22px] w-14 rounded bg-[#ececec] animate-pulse" />
          </div>
        ))}
      </div>

      <div
        className="rounded-[8px] border border-[#e8e8e8] bg-white divide-y divide-[#f2f2f2]"
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="px-4 py-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-[6px] bg-[#f0f0f0] animate-pulse shrink-0" />
            <div className="flex-1 flex flex-col gap-1.5">
              <div className="h-[12px] w-1/3 rounded bg-[#ececec] animate-pulse" />
              <div className="h-[10px] w-1/2 rounded bg-[#f3f3f3] animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
