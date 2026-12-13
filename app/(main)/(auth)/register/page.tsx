import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getCachedSeoStorefront } from "@/lib/queries";
import { RegisterForm } from "@/components/user/RegisterForm";

export const metadata: Metadata = {
  title: "Add New Admin Account",
  robots: { index: false, follow: false },
};

async function AdminOnlyRegisterContent() {
  await connection();
  const [session, seoStorefront] = await Promise.all([
    auth(),
    getCachedSeoStorefront().catch(() => null),
  ]);

  if (!session?.user) {
    redirect("/login?callbackUrl=%2Fregister");
  }

  if (session.user.role !== "admin") {
    redirect("/login?error=AccessDenied");
  }

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-[#f1f9f3] px-4 py-12">
      <RegisterForm
        brandName={seoStorefront?.siteConfig.brandName}
        logoUrl={seoStorefront?.siteConfig.logoUrl}
        createdByEmail={session.user.email}
      />
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-1 items-center justify-center bg-[#f1f9f3] px-4 py-12">
          <div className="h-[520px] w-full max-w-[460px] animate-pulse rounded-2xl bg-white shadow-lp-card" />
        </div>
      }
    >
      <AdminOnlyRegisterContent />
    </Suspense>
  );
}
