export default function Loading() {
  return (
    <div
      className="fixed inset-x-0 top-0 z-[130] h-1 overflow-hidden bg-espresso/15"
      role="status"
      aria-label="Loading page"
    >
      <div className="h-full w-1/3 animate-pulse rounded-r-full bg-gradient-to-r from-crimson via-brass-light to-crimson" />
    </div>
  );
}
