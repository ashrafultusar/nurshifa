import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { OverviewRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminDashboardData } from "@/lib/queries";

const TAB_TO_ROUTE: Record<string, string> = {
  orders: "/my-nursshifa-dashboard/orders",
  product: "/my-nursshifa-dashboard/product",
  delivery: "/my-nursshifa-dashboard/delivery",
  tracking: "/my-nursshifa-dashboard/tracking",
  fakeguard: "/my-nursshifa-dashboard/fake-guard",
  "fake-guard": "/my-nursshifa-dashboard/fake-guard",
  site: "/my-nursshifa-dashboard/site",
  security: "/my-nursshifa-dashboard/security",
};

async function OverviewContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const legacyTab = params?.tab;
  if (legacyTab && TAB_TO_ROUTE[legacyTab]) {
    redirect(TAB_TO_ROUTE[legacyTab]);
  }

  const result = await getAdminDashboardData();
  if (!result) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard");
  }

  return (
    <OverviewRouteView
      orders={result.snapshot.orders}
      blockedAttempts={result.snapshot.blockedAttempts}
      deliveryAreas={result.snapshot.deliveryAreas}
      product={result.snapshot.product}
    />
  );
}

export default function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <OverviewContent searchParams={searchParams} />
    </Suspense>
  );
}
