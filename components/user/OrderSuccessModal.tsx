"use client";

import React, { useEffect, useState } from "react";
import { SITE_CONFIG } from "@/data/product";
import { PhoneOutlineIcon, WhatsAppIcon } from "./Icons";

export interface SubmittedOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  deliveryLabel: string;
  deliveryEstimate?: string;
  deliveryCharge: number;
  subtotal: number;
  total: number;
}

interface OrderSuccessModalProps {
  order: SubmittedOrder | null;
  hotlineHref?: string;
  whatsappHref?: string;
  successTitle?: string;
  successSubtitle?: string;
  onClose: () => void;
}

export function OrderSuccessModal({
  order,
  hotlineHref,
  whatsappHref,
  successTitle,
  successSubtitle,
  onClose,
}: OrderSuccessModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const handleCopyOrderId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#212b36]/60 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-success-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-pop relative w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#dfe3e8] bg-white shadow-2xl">
        {/* Top Green Accent Banner */}
        <div className="bg-gradient-to-b from-[#00ab551f] to-white px-6 pt-7 pb-4 text-center">
          <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#159758] text-white shadow-lp-button">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-8 w-8"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#00ab5529] px-3 py-0.5 text-[11px] font-bold text-[#007b55]">
            Order Confirmed • Cash on Delivery
          </span>

          <h3
            id="order-success-title"
            className="ff-georgia mt-2.5 text-[22px] leading-snug font-bold text-[#212b36]"
          >
            {successTitle || "ধন্যবাদ! আপনার অর্ডারটি সফলভাবে সম্পন্ন হয়েছে"}
          </h3>

          <div className="mt-2.5 inline-flex items-center gap-2 rounded-lg border border-[#dfe3e8] bg-white px-3 py-1.5 text-[13px]">
            <span className="text-[#637381]">Order ID:</span>
            <span className="font-bold text-[#159758]">
              {order.orderNumber}
            </span>
            <button
              type="button"
              onClick={handleCopyOrderId}
              className="cursor-pointer rounded bg-[#f4f6f8] px-2 py-0.5 text-[11px] font-semibold text-[#212b36] hover:bg-[#dfe3e8]"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </div>

        {/* Summary Details */}
        <div className="px-6 pb-6">
          <div className="space-y-2.5 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4 text-[13px]">
            <div className="flex justify-between gap-2">
              <span className="text-[#637381]">Customer</span>
              <span className="text-right font-semibold text-[#212b36]">
                {order.customerName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#637381]">Phone</span>
              <span className="font-semibold text-[#212b36]">{order.phone}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#637381]">Address</span>
              <span className="text-right font-medium text-[#212b36]">
                {order.address}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-[#dfe3e8] pt-2.5">
              <span className="text-[#637381]">
                {order.variantLabel} × {order.quantity}
              </span>
              <span className="font-semibold text-[#212b36]">
                ৳{order.subtotal.toLocaleString("en-US")}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#637381]">
                Delivery ({order.deliveryLabel}
                {order.deliveryEstimate ? ` • ${order.deliveryEstimate}` : ""})
              </span>
              <span className="font-semibold text-[#212b36]">
                ৳{order.deliveryCharge.toLocaleString("en-US")}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-[#dfe3e8] pt-2.5 text-[15px]">
              <span className="font-bold text-[#212b36]">Total Payable</span>
              <span className="font-bold text-[#159758]">
                ৳{order.total.toLocaleString("en-US")}
              </span>
            </div>
          </div>

          <p className="mt-3.5 text-center text-[12px] leading-[18px] text-[#637381]">
            {successSubtitle ||
              "আমাদের প্রতিনিধি শীঘ্রই কল করে আপনার অর্ডারটি কনফার্ম করবেন।"}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={hotlineHref ?? SITE_CONFIG.hotlineHref}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2563eb] px-3 text-[13px] font-bold text-white transition-colors hover:bg-[#1d4ed8]"
            >
              <PhoneOutlineIcon className="h-4 w-4 text-white" />
              <span>হটলাইন</span>
            </a>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#16a34a] px-3 text-[13px] font-bold text-white transition-colors hover:bg-[#15803d]"
              >
                <WhatsAppIcon className="h-4 w-4 text-white" />
                <span>WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="shadow-lp-button h-11 flex-[1.4] cursor-pointer rounded-full bg-[#159758] px-4 text-[14px] font-bold text-white transition-colors hover:bg-[#007b55]"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
