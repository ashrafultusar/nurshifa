import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminDashboardData } from "@/lib/queries";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";

async function AdminDashboardLoader() {
  const result = await getAdminDashboardData();
  if (!result) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard");
  }

  return (
    <AdminWorkspace
      initialData={result.snapshot}
      currentAdmin={result.currentAdmin}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8] text-[14px] font-semibold text-[#637381]">
          Loading secured admin console...
        </div>
      }
    >
      <AdminDashboardLoader />
    </Suspense>
  );
}
