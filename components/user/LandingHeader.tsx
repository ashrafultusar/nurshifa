import React from "react";
import Link from "next/link";
import { SITE_CONFIG, TRUST_SIGNALS } from "@/data/product";
import type { SiteProfileConfig } from "@/db/store";
import {
  BanknoteIcon,
  BrandLogo,
  LeafIcon,
  PhoneOutlineIcon,
  StarIcon,
  TruckIcon,
} from "./Icons";

function renderTrustIcon(id: string) {
  switch (id) {
    case "natural":
      return <LeafIcon className="h-[18px] w-[18px] text-[#159758]" />;
    case "cod":
      return <BanknoteIcon className="h-[18px] w-[18px] text-[#159758]" />;
    case "delivery":
      return <TruckIcon className="h-[18px] w-[18px] text-[#159758]" />;
    default:
      return <StarIcon className="h-[18px] w-[18px] text-[#159758]" />;
  }
}

interface LandingHeaderProps {
  siteConfig?: SiteProfileConfig;
}

export function LandingHeader({ siteConfig }: LandingHeaderProps) {
  const brandName = siteConfig?.brandName ?? SITE_CONFIG.brandName;
  const logoUrl = siteConfig?.logoUrl ?? "";
  const hotlineHref = siteConfig?.hotlineHref ?? SITE_CONFIG.hotlineHref;
  const hotlineDisplay =
    siteConfig?.hotlineDisplay ?? SITE_CONFIG.hotlineDisplay;
  const headerOrderLabel = siteConfig?.headerOrderLabel || "Order Now";
  const trustSignals = siteConfig?.trustSignals ?? TRUST_SIGNALS;

  return (
    <header
      id="top"
      className="sticky top-0 z-40 w-full bg-white lg:border-b lg:border-[#f4f6f8]"
    >
      {/* Mobile Header */}
      <div className="flex h-[72px] items-center justify-between px-4 lg:hidden">
        <Link href="/" aria-label={`${brandName} Home`}>
          <BrandLogo size="sm" brandName={brandName} logoUrl={logoUrl} />
        </Link>
        <a
          href={hotlineHref}
          aria-label="Call now"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#159758] transition-colors hover:bg-[#00ab551f]"
        >
          <PhoneOutlineIcon className="h-6 w-6" />
        </a>
      </div>

      {/* Desktop Header */}
      <div className="mx-auto hidden h-20 max-w-[1440px] items-center justify-between gap-6 px-20 lg:flex">
        <div className="flex items-center gap-10 xl:gap-12">
          <Link href="/" aria-label={`${brandName} Home`}>
            <BrandLogo size="md" brandName={brandName} logoUrl={logoUrl} />
          </Link>

          <ul
            aria-label="Landing page trust signals"
            className="flex items-center gap-6 xl:gap-8"
          >
            {trustSignals.map((signal) => (
              <li
                key={signal.id}
                className={`${
                  signal.xlOnly ? "hidden xl:flex" : "flex"
                } items-center gap-2 text-[14px] font-semibold text-[#212b36] lg:text-[15px]`}
              >
                {renderTrustIcon(signal.id)}
                <span className="whitespace-nowrap">{signal.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <a
          href={hotlineHref}
          className="group flex shrink-0 items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-[#f1f9f3]"
        >
          <PhoneOutlineIcon className="h-5 w-5 text-[#159758]" />
          <div className="flex flex-col leading-tight">
            <span className="text-[12px] font-normal text-[#212b36] lg:text-[13px]">
              {headerOrderLabel}
            </span>
            <span className="text-[14px] font-bold text-[#159758] group-hover:text-[#007b55] lg:text-[15px]">
              {hotlineDisplay}
            </span>
          </div>
        </a>
      </div>
    </header>
  );
}
