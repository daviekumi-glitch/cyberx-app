import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="cx-container space-y-6 py-12">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-2/3 max-w-md" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}
