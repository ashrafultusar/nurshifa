import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { DeliveryRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminDeliveryData } from "@/lib/queries";

async function DeliveryContent() {
  const areas = await getAdminDeliveryData();
  if (!areas) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/delivery");
  }
  return <DeliveryRouteView initialAreas={areas} />;
}

export default function AdminDeliveryPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <DeliveryContent />
    </Suspense>
  );
}
