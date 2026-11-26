export default function StorefrontLoading() {
  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr] animate-pulse">
      <div className="h-72 rounded-xl border border-slate-200 bg-white p-4" />
      <div className="space-y-4">
        <div className="h-8 w-40 rounded bg-slate-200" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="aspect-square bg-slate-200" />
              <div className="space-y-2 p-4">
                <div className="h-3 w-20 rounded bg-slate-200" />
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-5 w-24 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
