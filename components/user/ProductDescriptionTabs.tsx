"use client";

import React, { useState } from "react";

type DescriptionTab = "description" | "shipping" | "returns";

interface ProductDescriptionTabsProps {
  descriptionPanel: React.ReactNode;
  shippingPanel: React.ReactNode;
  returnsPanel: React.ReactNode;
  className?: string;
}

export function ProductDescriptionTabs({
  descriptionPanel,
  shippingPanel,
  returnsPanel,
  className,
}: ProductDescriptionTabsProps) {
  const [activeTab, setActiveTab] = useState<DescriptionTab>("description");

  return (
    <section
      aria-label="Product description"
      className={
        className ??
        "mx-4 mt-4 mb-6 rounded-2xl border border-[#dfe3e8] bg-white p-4 shadow-sm sm:mx-6 sm:p-6 lg:mx-0 lg:mt-8 lg:mb-0 lg:w-full lg:border-0 lg:p-7 lg:shadow-lp-card"
      }
    >
      {/* 3-Tab Segmented Header */}
      <div
        role="tablist"
        aria-orientation="horizontal"
        className="grid w-full grid-cols-3 rounded-lg bg-[#f4f6f8] p-[3px]"
      >
        {(
          [
            { id: "description", label: "বিস্তারিত" },
            { id: "shipping", label: "ডেলিভারি" },
            { id: "returns", label: "রিটার্ন" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-md px-2 py-2 text-xs whitespace-nowrap transition-all sm:py-2.5 sm:text-sm ${
                isActive
                  ? "bg-white font-semibold text-[#212b36] shadow-sm"
                  : "font-medium text-[#637381] hover:text-[#212b36]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "description" && (
        <div role="tabpanel" className="mt-4 sm:mt-6">
          {descriptionPanel}
        </div>
      )}

      {activeTab === "shipping" && (
        <div
          role="tabpanel"
          className="mt-4 space-y-3 text-[14px] leading-[22px] text-[#212b36] sm:mt-6 sm:space-y-4"
        >
          {shippingPanel}
        </div>
      )}

      {activeTab === "returns" && (
        <div
          role="tabpanel"
          className="mt-4 space-y-3 text-[14px] leading-[22px] text-[#212b36] sm:mt-6 sm:space-y-4"
        >
          {returnsPanel}
        </div>
      )}
    </section>
  );
}
