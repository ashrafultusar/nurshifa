import React from "react";

export function AdminPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dashboard section"
      className="space-y-6"
    >
      <div className="rounded-xl border border-[#dfe3e8] bg-white p-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#f4f6f8] pb-5">
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-[#f4f6f8]" />
            <div className="h-6 w-64 rounded bg-[#dfe3e8]/60" />
          </div>
          <div className="h-10 w-32 rounded-lg bg-[#f4f6f8]" />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-24 rounded-xl bg-[#f4f6f8]" />
          <div className="h-24 rounded-xl bg-[#f4f6f8]" />
          <div className="h-24 rounded-xl bg-[#f4f6f8]" />
          <div className="h-24 rounded-xl bg-[#f4f6f8]" />
        </div>
        <div className="mt-5 h-56 rounded-xl bg-[#f9fafb]" />
      </div>
    </div>
  );
}
