export default function ProductDetailLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-4 w-64 rounded bg-slate-200" />
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square rounded-xl border border-slate-200 bg-slate-200" />
        <div className="space-y-5">
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="h-9 w-3/4 rounded bg-slate-200" />
          <div className="h-8 w-36 rounded bg-slate-200" />
          <div className="h-20 w-full rounded bg-slate-200" />
          <div className="h-12 w-full rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
