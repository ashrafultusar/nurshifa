import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { TrackingRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminSettingsData } from "@/lib/queries";

async function TrackingContent() {
  const settings = await getAdminSettingsData();
  if (!settings) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/tracking");
  }
  return <TrackingRouteView initialSettings={settings} />;
}

export default function AdminTrackingPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <TrackingContent />
    </Suspense>
  );
}
