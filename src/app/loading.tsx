import { SkeletonGrid } from "@/components/MotionPrimitives";

export default function Loading() {
  return (
    <div className="min-h-[60vh]" role="status" aria-label="Loading page">
      <div className="fixed inset-x-0 top-0 z-[130] h-1 overflow-hidden bg-espresso/15">
        <div className="h-full w-1/3 animate-pulse rounded-r-full bg-gradient-to-r from-crimson via-brass-light to-crimson" />
      </div>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-56 animate-pulse rounded-xl bg-sand" />
        <SkeletonGrid count={8} />
      </div>
    </div>
  );
}
