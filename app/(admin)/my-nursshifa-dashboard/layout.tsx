import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminNavCounts } from "@/db/store";

async function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/my-nursshifa-dashboard");
  }
  if (session.user.role !== "admin") {
    redirect("/login?error=AccessDenied");
  }

  const counts = await getAdminNavCounts();

  return (
    <AdminShell
      currentAdmin={{
        id: session.user.id,
        name: session.user.name ?? "Admin",
        email: session.user.email ?? "",
        role: session.user.role,
      }}
      counts={counts}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8] text-[14px] font-semibold text-[#637381]">
          Verifying admin session...
        </div>
      }
    >
      <AdminAuthGuard>{children}</AdminAuthGuard>
    </Suspense>
  );
}
