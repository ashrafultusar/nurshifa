import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { OrdersRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminOrdersData } from "@/lib/queries";

async function OrdersContent() {
  const orders = await getAdminOrdersData();
  if (!orders) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/orders");
  }
  return <OrdersRouteView initialOrders={orders} />;
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <OrdersContent />
    </Suspense>
  );
}
