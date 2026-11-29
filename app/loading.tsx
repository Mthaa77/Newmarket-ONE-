export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[40vh] items-center justify-center">
      <div className="flex items-center gap-3 rounded-2xl border border-[#DCE4EC] bg-white px-5 py-4 text-sm text-[#14283C] shadow-sm dark:border-[#24364C] dark:bg-[#121E2D] dark:text-[#F7F0E5]">
        <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-[#D2B17C] border-t-transparent motion-reduce:animate-none" />
        Loading workspace…
      </div>
    </div>
  );
}
