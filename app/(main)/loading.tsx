import React from "react";

export default function MainLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f1f9f3]">
      <div className="h-[72px] w-full bg-white lg:h-20" />
      <div className="mx-auto w-full max-w-[1440px] flex-1 lg:pt-6 lg:pr-6 lg:pb-16 lg:pl-20">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(620px,3fr)] lg:gap-x-5">
          <div className="aspect-square w-full animate-pulse bg-[#e6efe8] lg:max-w-[536px] lg:rounded-2xl" />
          <div className="h-[540px] w-full animate-pulse rounded-2xl bg-white p-7 lg:shadow-lp-card" />
        </div>
      </div>
    </div>
  );
}
