import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { SiteRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminSettingsData } from "@/lib/queries";

async function SiteContent() {
  const settings = await getAdminSettingsData();
  if (!settings) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/site");
  }
  return <SiteRouteView initialSettings={settings} />;
}

export default function AdminSitePage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <SiteContent />
    </Suspense>
  );
}
