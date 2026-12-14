import React, { memo } from "react";
import Image from "next/image";
import { ProductVariant } from "@/data/product";
import {
  DEFAULT_IMAGE_BLUR_DATA_URL,
  shouldSkipNextImageOptimization,
} from "@/lib/image-seo";

interface OrderSummaryCardProps {
  productName: string;
  productImage: string;
  variant: ProductVariant;
  quantity: number;
  deliveryCharge: number;
  privacyNoticeText?: string;
}

function formatTk(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}

export const OrderSummaryCard = memo(function OrderSummaryCard({
  productName,
  productImage,
  variant,
  quantity,
  deliveryCharge,
  privacyNoticeText,
}: OrderSummaryCardProps) {
  const subtotal = variant.price * quantity;
  const totalPrice = subtotal + deliveryCharge;

  return (
    <div>
      <div className="rounded-xl border border-[#dfe3e8] bg-white p-5 lg-short:p-4">
        {/* Product Line Item */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[4px] border border-[#dfe3e8] bg-white">
              <Image
                src={productImage}
                alt={`${productName} — ${variant.label}`}
                fill
                sizes="48px"
                quality={75}
                loading="eager"
                decoding="async"
                placeholder="blur"
                blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
                unoptimized={shouldSkipNextImageOptimization(productImage)}
                className="object-contain p-0.5"
              />
            </div>
            <div className="min-w-0">
              <p className="line-clamp-2 text-[14px] leading-[20px] font-semibold text-[#212b36] lg:text-[15px] lg:leading-[22px]">
                {productName}
              </p>
              <p className="mt-0.5 text-[12px] leading-[18px] font-medium text-[#159758] lg:text-[13px]">
                {variant.label} | {quantity}x
              </p>
            </div>
          </div>

          <span className="shrink-0 text-[14px] leading-[20px] font-semibold text-[#212b36] lg:text-[15px]">
            {formatTk(subtotal)}
          </span>
        </div>

        {/* Breakdown */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[#919eab] lg:text-[13px]">Subtotal</span>
            <span className="text-[14px] font-semibold text-[#212b36] lg:text-[15px]">
              {formatTk(subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[#919eab] lg:text-[13px]">Delivery Charge</span>
            <span className="text-[14px] font-semibold text-[#212b36] lg:text-[15px]">
              {formatTk(deliveryCharge)}
            </span>
          </div>
        </div>

        {/* Total */}
        <div className="mt-3 flex items-center justify-between border-t border-[#dfe3e8] pt-3">
          <span className="text-[12px] text-[#919eab] lg:text-[13px]">Total Price</span>
          <span className="text-[16px] font-semibold text-[#159758] lg:text-[18px]">
            {formatTk(totalPrice)}
          </span>
        </div>
      </div>

      {/* Privacy Disclaimer */}
      <p
        id="privacy-notice"
        className="mt-3.5 text-[12px] leading-[18px] text-[#637381] lg:text-[13px] lg:leading-[20px]"
      >
        {privacyNoticeText?.trim() ? (
          privacyNoticeText
        ) : (
          <>
            Your personal data will be used to process your order, support your
            experience throughout this website, and for other purposes described
            in our{" "}
            <a
              href="#privacy-notice"
              className="font-semibold text-[#159758] hover:underline"
            >
              privacy policy
            </a>
            .
          </>
        )}
      </p>
    </div>
  );
});
