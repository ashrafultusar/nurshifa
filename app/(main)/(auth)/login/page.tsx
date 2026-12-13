import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getCachedSeoStorefront } from "@/lib/queries";
import { LoginForm } from "@/components/user/LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

async function LoginContent() {
  await connection();
  const [session, seoStorefront] = await Promise.all([
    auth(),
    getCachedSeoStorefront().catch(() => null),
  ]);
  return (
    <LoginForm
      currentUserEmail={session?.user?.email}
      currentUserRole={session?.user?.role}
      brandName={seoStorefront?.siteConfig.brandName}
      logoUrl={seoStorefront?.siteConfig.logoUrl}
    />
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-[#f1f9f3] px-4 py-12">
      <Suspense
        fallback={
          <div className="h-[460px] w-full max-w-[440px] animate-pulse rounded-2xl bg-white shadow-lp-card" />
        }
      >
        <LoginContent />
      </Suspense>
    </main>
  );
}
