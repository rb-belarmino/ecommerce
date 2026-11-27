export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-[1080px] animate-pulse space-y-6">
      <div className="h-4 w-64 rounded bg-[#f2f2f2]" />
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="aspect-square rounded-[14px] border border-[#dddddd] bg-[#f2f2f2]" />
        <div className="space-y-5 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <div className="h-6 w-36 rounded bg-[#f2f2f2]" />
          <div className="h-10 w-full rounded-lg bg-[#f2f2f2]" />
          <div className="h-10 w-full rounded-lg bg-[#f2f2f2]" />
          <div className="h-12 w-full rounded-lg bg-[#f2f2f2]" />
        </div>
      </div>
    </div>
  );
}
