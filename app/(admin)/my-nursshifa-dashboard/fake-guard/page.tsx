import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { FakeGuardRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminFakeGuardData } from "@/lib/queries";

async function FakeGuardContent() {
  const data = await getAdminFakeGuardData();
  if (!data) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/fake-guard");
  }
  return (
    <FakeGuardRouteView
      initialSettings={data.settings}
      initialBlockedAttempts={data.blockedAttempts}
    />
  );
}

export default function AdminFakeGuardPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <FakeGuardContent />
    </Suspense>
  );
}
