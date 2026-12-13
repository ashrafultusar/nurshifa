import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { SecurityRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminSecurityPageData } from "@/lib/queries";

async function SecurityContent() {
  const data = await getAdminSecurityPageData();
  if (!data) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/security");
  }
  return (
    <SecurityRouteView
      initialUsers={data.users}
      initialAuditLogs={data.auditLogs}
      currentAdminId={data.currentAdminId}
    />
  );
}

export default function AdminSecurityPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <SecurityContent />
    </Suspense>
  );
}
