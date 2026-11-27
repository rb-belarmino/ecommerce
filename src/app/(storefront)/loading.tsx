export default function StorefrontLoading() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-[248px_1fr]">
      <div className="h-72 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5" />
      <div className="space-y-6">
        <div className="h-9 w-44 rounded-lg bg-[#f2f2f2]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="overflow-hidden rounded-[14px] bg-[#ffffff]">
              <div className="aspect-square rounded-[14px] bg-[#f2f2f2]" />
              <div className="space-y-2 p-4">
                <div className="h-3.5 w-20 rounded bg-[#f2f2f2]" />
                <div className="h-5 w-3/4 rounded bg-[#f2f2f2]" />
                <div className="h-4 w-24 rounded bg-[#f2f2f2]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
