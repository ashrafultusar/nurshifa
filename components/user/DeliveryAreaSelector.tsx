"use client";

import React, { memo } from "react";
import { DeliveryArea } from "@/data/product";
import { CheckBadgeIcon, PinInputIcon } from "./Icons";

interface DeliveryAreaSelectorProps {
  areas: DeliveryArea[];
  selectedAreaId: DeliveryArea["id"];
  onSelect: (id: DeliveryArea["id"]) => void;
}

export const DeliveryAreaSelector = memo(function DeliveryAreaSelector({
  areas,
  selectedAreaId,
  onSelect,
}: DeliveryAreaSelectorProps) {
  return (
    <div>
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#159758] text-white">
          <PinInputIcon className="h-[18px] w-[18px]" />
        </span>
        <h2 className="text-[16px] font-semibold text-[#212b36] lg:text-[18px]">
          Select your delivery area
        </h2>
      </div>

      <div
        role="radiogroup"
        aria-label="Delivery area"
        className={`mt-4 grid gap-2.5 ${
          areas.length === 2
            ? "grid-cols-2"
            : areas.length === 1
              ? "grid-cols-1"
              : "grid-cols-2 sm:grid-cols-3"
        }`}
      >
        {areas.map((area) => {
          const isSelected = area.id === selectedAreaId;
          return (
            <button
              key={area.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(area.id)}
              className={`relative flex min-h-[64px] cursor-pointer flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center transition-all ${
                isSelected
                  ? "border-[#159758] bg-[#00ab551f]"
                  : "border-[#dfe3e8] bg-white hover:border-[#919eab]"
              }`}
            >
              {isSelected && (
                <span className="absolute -top-2 -right-2">
                  <CheckBadgeIcon size="md" />
                </span>
              )}
              <span className="text-[12px] leading-[16px] font-medium text-[#212b36] lg:text-[13px]">
                {area.label}
              </span>
              <span
                className={`mt-1 text-[15px] leading-[20px] font-bold lg:text-[16px] ${
                  isSelected ? "text-[#159758]" : "text-[#212b36]"
                }`}
              >
                ৳{area.charge}
              </span>
              {area.estimatedDays && (
                <span className="mt-0.5 text-[10px] text-[#637381] lg:text-[11px]">
                  {area.estimatedDays}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
});
