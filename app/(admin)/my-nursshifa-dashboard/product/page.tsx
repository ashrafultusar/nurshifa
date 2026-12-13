import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { ProductRouteView } from "@/components/admin/AdminSectionViews";
import { getAdminProductData } from "@/lib/queries";

async function ProductContent() {
  const product = await getAdminProductData();
  if (!product) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard/product");
  }
  return <ProductRouteView initialProduct={product} />;
}

export default function AdminProductPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <ProductContent />
    </Suspense>
  );
}
