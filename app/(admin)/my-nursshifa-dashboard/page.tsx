import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminDashboardData } from "@/lib/queries";
import { type AdminTab, AdminWorkspace } from "@/components/admin/AdminWorkspace";

const VALID_TABS = new Set<AdminTab>([
  "overview",
  "orders",
  "product",
  "delivery",
  "tracking",
  "fakeguard",
  "site",
  "security",
]);

async function AdminDashboardLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ tab?: string }>;
}) {
  const [result, params] = await Promise.all([
    getAdminDashboardData(),
    searchParamsPromise,
  ]);

  if (!result) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard");
  }

  const rawTab = params?.tab as AdminTab | undefined;
  const initialTab: AdminTab =
    rawTab && VALID_TABS.has(rawTab) ? rawTab : "overview";

  return (
    <AdminWorkspace
      initialData={result.snapshot}
      currentAdmin={result.currentAdmin}
      initialTab={initialTab}
    />
  );
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8] text-[14px] font-semibold text-[#637381]">
          Loading secured admin console...
        </div>
      }
    >
      <AdminDashboardLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
