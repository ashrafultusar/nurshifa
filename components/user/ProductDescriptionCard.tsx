import React from "react";
import { CheckBadgeIcon, LeafIcon } from "./Icons";

interface ProductDescriptionCardProps {
  productName?: string;
  description: string;
  highlights: string[];
  howToUse: string;
}

export function ProductDescriptionCard({
  productName,
  description,
  highlights,
  howToUse,
}: ProductDescriptionCardProps) {
  const shortProductTitle = productName
    ? productName.split("-")[0]?.split("(")[0]?.trim() || productName
    : "প্রোডাক্ট";

  return (
    <section
      aria-label="Product description"
      className="order-3 mx-4 mt-4 mb-6 rounded-2xl border border-[#dfe3e8] bg-white p-5 sm:mx-6 lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-0 lg:mb-0 lg:max-w-[536px] lg:p-6 lg:shadow-lp-card"
    >
      <div className="flex items-center gap-2.5 border-b border-[#f4f6f8] pb-3.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#00ab551f] text-[#159758]">
          <LeafIcon className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h2 className="ff-georgia text-[16px] font-bold text-[#212b36] lg:text-[20px]">
            প্রোডাক্ট সম্পর্কে বিস্তারিত
          </h2>
          <p className="text-[11px] font-medium text-[#637381] lg:text-[12px]">
            100% Pure Natural &amp; Herbal Superfood Blend
          </p>
        </div>
      </div>

      <p className="mt-4 text-[14px] leading-[22px] text-[#637381] lg:text-[15.5px] lg:leading-[25px]">
        {description}
      </p>

      {highlights.length > 0 && (
        <div className="mt-4">
          <h3 className="text-[13px] font-bold text-[#212b36] lg:text-[15px]">
            কেন {shortProductTitle} সেরা?
          </h3>
          <ul className="mt-2.5 space-y-2">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13px] leading-[20px] text-[#212b36] lg:text-[14.5px] lg:leading-[22px]"
              >
                <span className="mt-0.5 shrink-0">
                  <CheckBadgeIcon size="sm" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {howToUse && (
        <div className="mt-4 rounded-xl border border-[#159758]/20 bg-[#f1f9f3] p-3.5">
          <p className="text-[12px] font-bold text-[#007b55] lg:text-[13px]">
            খাওয়ার নিয়ম (How to Use)
          </p>
          <p className="mt-1 text-[13px] leading-[20px] text-[#212b36] lg:text-[14.5px] lg:leading-[22px]">
            {howToUse}
          </p>
        </div>
      )}
    </section>
  );
}
