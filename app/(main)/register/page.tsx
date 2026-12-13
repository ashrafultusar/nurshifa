import React from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/components/user/RegisterForm";

export const metadata: Metadata = {
  title: "Create Account",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-[#f1f9f3] px-4 py-12">
      <RegisterForm />
    </main>
  );
}
