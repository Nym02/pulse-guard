import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/dashboard/loading-skeleton";
import { MonitorDetails } from "@/components/dashboard/monitor-details";

export default function MonitorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton details />}>
      <MonitorDetails params={params} />
    </Suspense>
  );
}
