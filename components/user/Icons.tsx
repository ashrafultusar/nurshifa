import React from "react";
import Image from "next/image";
import { shouldSkipNextImageOptimization } from "@/lib/image-seo";

export function BrandLogo({
  size = "md",
  brandName = "Nurshifa",
  logoUrl,
}: {
  size?: "sm" | "md" | "lg";
  brandName?: string;
  logoUrl?: string;
}) {
  const cleanBrand = brandName.trim() || "Nurshifa";
  const cleanLogoUrl = logoUrl?.trim();

  if (cleanLogoUrl) {
    const imgSizeClass =
      size === "lg"
        ? "h-12 max-w-[220px]"
        : size === "sm"
          ? "h-8 max-w-[155px]"
          : "h-10 max-w-[190px]";
    const imgSizes =
      size === "lg" ? "220px" : size === "sm" ? "155px" : "190px";

    return (
      <span className="inline-flex items-center select-none">
        <Image
          src={cleanLogoUrl}
          alt={`${cleanBrand} Logo`}
          width={220}
          height={64}
          sizes={imgSizes}
          quality={85}
          loading={size !== "lg" ? "eager" : "lazy"}
          decoding="async"
          unoptimized={shouldSkipNextImageOptimization(cleanLogoUrl)}
          className={`${imgSizeClass} w-auto object-contain object-left`}
        />
      </span>
    );
  }

  const iconSize =
    size === "lg"
      ? "h-12 w-12"
      : size === "sm"
        ? "h-7 w-7"
        : "h-8 w-8";
  const textSize =
    size === "lg"
      ? "text-[26px]"
      : size === "sm"
        ? "text-[18px]"
        : "text-[21px]";

  const splitIndex =
    cleanBrand.toLowerCase() === "nurshifa"
      ? 3
      : cleanBrand.includes(" ")
        ? cleanBrand.indexOf(" ")
        : Math.ceil(cleanBrand.length / 2);
  const firstPart = cleanBrand.slice(0, splitIndex);
  const secondPart = cleanBrand.slice(splitIndex);

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={iconSize}
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="18"
          stroke="#159758"
          strokeWidth="2.4"
          fill="#ffffff"
        />
        <path
          d="M20 31C20 31 11 25.5 11 16.5C11 13.5 13 10.5 16.5 9.5C18.5 13.5 19.5 18 20 22.5C20.5 18 22 13 26.5 10.5C28.5 12.2 29.5 14.8 29.5 17.5C29.5 25.5 20 31 20 31Z"
          stroke="#159758"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M20 31V18"
          stroke="#159758"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`${textSize} font-bold tracking-tight leading-none`}
      >
        <span className="text-[#212b36]">{firstPart}</span>
        {secondPart && <span className="text-[#159758]">{secondPart}</span>}
      </span>
    </span>
  );
}

export function LeafIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

export function BanknoteIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="12" x="2" y="6" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  );
}

export function TruckIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="17" cy="18" r="2" />
      <circle cx="7" cy="18" r="2" />
    </svg>
  );
}

export function StarIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export function PhoneOutlineIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

export function UserInputIcon({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function PinInputIcon({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function NotePencilIcon({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
    </svg>
  );
}

export function CheckBadgeIcon({
  size = "sm",
}: {
  size?: "sm" | "md";
}) {
  const dims = size === "md" ? "h-5 w-5" : "h-4 w-4";
  const svgDims = size === "md" ? "h-3 w-3" : "h-2.5 w-2.5";

  return (
    <span
      className={`${dims} inline-flex items-center justify-center rounded-full bg-[#159758] text-white shadow-sm`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={svgDims}
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </span>
  );
}

export function ShoppingBagIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export function MailOutlineIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function ChevronRightIcon({
  className = "h-3.5 w-3.5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function SocialIcon({ name }: { name: string }) {
  switch (name) {
    case "Facebook":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#1877F2]" aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
        </svg>
      );
    case "Instagram":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            stroke="#E1306C"
            strokeWidth="2"
          />
          <circle cx="12" cy="12" r="4" stroke="#E1306C" strokeWidth="2" />
          <circle cx="17.5" cy="6.5" r="1.2" fill="#E1306C" />
        </svg>
      );
    case "LinkedIn":
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#0A66C2]" aria-hidden="true">
          <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002ZM7 8.48H3V21h4V8.48Zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#FF0000]" aria-hidden="true">
          <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
        </svg>
      );
  }
}

export function ChatBubbleIcon({
  className = "h-6 w-6",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3C6.48 3 2 6.92 2 11.75c0 2.56 1.25 4.87 3.25 6.48-.12 1.2-.58 2.45-1.35 3.36a.5.5 0 0 0 .44.82c1.73-.17 3.4-.77 4.72-1.68.93.22 1.92.34 2.94.34 5.52 0 10-3.92 10-8.75S17.52 3 12 3Zm-3.5 9.75a1 1 0 1 1 0-2h7a1 1 0 1 1 0 2h-7Zm0-3.25a1 1 0 1 1 0-2h7a1 1 0 1 1 0 2h-7Z" />
    </svg>
  );
}

export function WhatsAppIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.79 14.07c-.24.68-1.42 1.3-1.97 1.38-.51.07-1.15.1-1.86-.12-.43-.14-.99-.32-1.7-.63-2.99-1.29-4.94-4.32-5.09-4.52-.15-.2-1.22-1.62-1.22-3.09 0-1.47.77-2.2 1.04-2.5.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.19.01.44-.07.69.53.26.62.87 2.13.95 2.28.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.75.82 2.05.97.3.15.5.22.57.35.08.13.08.73-.16 1.41Z" />
    </svg>
  );
}

export function FooterWave() {
  return (
    <div className="w-full overflow-hidden leading-none" aria-hidden="true">
      <svg
        viewBox="0 0 1440 83"
        preserveAspectRatio="none"
        className="h-[43px] w-full lg:h-[83px]"
      >
        <path
          d="M0,44 C72,18 144,18 216,44 C288,70 360,70 432,44 C504,18 576,18 648,44 C720,70 792,70 864,44 C936,18 1008,18 1080,44 C1152,70 1224,70 1296,44 C1368,18 1404,28 1440,44 L1440,83 L0,83 Z"
          fill="#0f0f0f"
          fillOpacity="0.08"
        />
      </svg>
    </div>
  );
}
