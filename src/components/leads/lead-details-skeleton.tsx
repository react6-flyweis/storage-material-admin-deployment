import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the lead details layout so the page doesn't jump when the lead loads. */
export default function LeadDetailsSkeleton() {
  return (
    <div className="space-y-6 p-6" aria-busy="true" aria-label="Loading lead details">
      {/* Back + page title */}
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-20" />
        <Skeleton className="h-6 w-64" />
      </div>

      <Card className="flex-1">
        <CardHeader className="border-b">
          {/* Title + action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-28" />
          </div>
          <Skeleton className="mt-3 h-4 w-80" />
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Tabs */}
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-28 shrink-0" />
            ))}
          </div>

          {/* Project summary */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>

          {/* Contact / assignment / status */}
          <div className="grid grid-cols-1 gap-6 border-t pt-6 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-4 w-36" />
                <div className="space-y-3 rounded-lg bg-gray-50/50 p-4">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-44" />
                </div>
              </div>
            ))}
          </div>

          {/* Scoring / lifecycle cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full md:col-span-3" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
