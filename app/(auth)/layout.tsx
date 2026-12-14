import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f1f9f3] text-[#212b36]">
      {children}
    </div>
  );
}
