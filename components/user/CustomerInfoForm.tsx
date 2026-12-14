"use client";

import React, { memo } from "react";
import {
  NotePencilIcon,
  PhoneOutlineIcon,
  PinInputIcon,
  UserInputIcon,
} from "./Icons";

export interface CustomerFormValues {
  fullName: string;
  phone: string;
  address: string;
  customerNote: string;
  website?: string;
}

export interface CustomerFormErrors {
  fullName?: string;
  phone?: string;
  address?: string;
}

interface CustomerInfoFormProps {
  values: CustomerFormValues;
  errors: CustomerFormErrors;
  onChange: (field: keyof CustomerFormValues, value: string) => void;
}

export const CustomerInfoForm = memo(function CustomerInfoForm({
  values,
  errors,
  onChange,
}: CustomerInfoFormProps) {
  return (
    <div
      id="enter-your-info"
      className="mt-6 scroll-mt-24 rounded-xl transition-all lg-short:mt-4"
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#159758] text-white">
          <UserInputIcon className="h-[18px] w-[18px]" />
        </span>
        <h2 className="text-[16px] font-semibold text-[#212b36] lg:text-[18px]">
          Enter your information
        </h2>
      </div>

      <div className="mt-5 space-y-4 lg-short:space-y-3">
        {/* Invisible bot honeypot trap */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="lp-website">Website</label>
          <input
            id="lp-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website ?? ""}
            onChange={(e) => onChange("website", e.target.value)}
          />
        </div>

        {/* Full Name */}
        <div>
          <div className="relative">
            <label
              htmlFor="lp-fullName"
              className="pointer-events-none absolute -top-2 left-3 z-10 bg-white px-1 text-[12px] leading-none font-medium text-neutral-500 lg:text-[13px]"
            >
              Full Name <span className="text-[#ff4842]">*</span>
            </label>
            <div
              className={`flex h-[46px] items-center gap-2.5 rounded-lg border bg-white px-3.5 transition-shadow focus-within:ring-4 ${
                errors.fullName
                  ? "border-[#ff4842] focus-within:ring-[#ff4842]/15"
                  : "border-neutral-500 focus-within:border-[#159758] focus-within:ring-[#159758]/12"
              }`}
            >
              <UserInputIcon className="h-4 w-4 shrink-0 text-neutral-400" />
              <input
                id="lp-fullName"
                name="fullName"
                type="text"
                required
                value={values.fullName}
                onChange={(e) => onChange("fullName", e.target.value)}
                placeholder="আপনার নাম লিখুন...."
                className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-neutral-400 focus:outline-none lg:text-[15px]"
              />
            </div>
          </div>
          {errors.fullName && (
            <p className="mt-1 text-[12px] text-[#ff4842]">
              {errors.fullName}
            </p>
          )}
        </div>

        {/* Phone Number */}
        <div>
          <div className="relative">
            <label
              htmlFor="lp-phone"
              className="pointer-events-none absolute -top-2 left-3 z-10 bg-white px-1 text-[12px] leading-none font-medium text-neutral-500 lg:text-[13px]"
            >
              Phone Number <span className="text-[#ff4842]">*</span>
            </label>
            <div
              className={`flex h-[46px] items-center gap-2.5 rounded-lg border bg-white px-3.5 transition-shadow focus-within:ring-4 ${
                errors.phone
                  ? "border-[#ff4842] focus-within:ring-[#ff4842]/15"
                  : "border-neutral-500 focus-within:border-[#159758] focus-within:ring-[#159758]/12"
              }`}
            >
              <PhoneOutlineIcon className="h-4 w-4 shrink-0 text-neutral-400" />
              <input
                id="lp-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                required
                value={values.phone}
                onChange={(e) => onChange("phone", e.target.value)}
                placeholder="01xxxxxxxxx"
                className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-neutral-400 focus:outline-none lg:text-[15px]"
              />
            </div>
          </div>
          {errors.phone && (
            <p className="mt-1 text-[12px] text-[#ff4842]">{errors.phone}</p>
          )}
        </div>

        {/* Address */}
        <div>
          <div className="relative">
            <label
              htmlFor="lp-address"
              className="pointer-events-none absolute -top-2 left-3 z-10 bg-white px-1 text-[12px] leading-none font-medium text-neutral-500 lg:text-[13px]"
            >
              Address <span className="text-[#ff4842]">*</span>
            </label>
            <div
              className={`flex h-[46px] items-center gap-2.5 rounded-lg border bg-white px-3.5 transition-shadow focus-within:ring-4 ${
                errors.address
                  ? "border-[#ff4842] focus-within:ring-[#ff4842]/15"
                  : "border-neutral-500 focus-within:border-[#159758] focus-within:ring-[#159758]/12"
              }`}
            >
              <PinInputIcon className="h-4 w-4 shrink-0 text-neutral-400" />
              <input
                id="lp-address"
                name="address"
                type="text"
                required
                value={values.address}
                onChange={(e) => onChange("address", e.target.value)}
                placeholder="আপনার ঠিকানা লিখুন...."
                className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-neutral-400 focus:outline-none lg:text-[15px]"
              />
            </div>
          </div>
          {errors.address && (
            <p className="mt-1 text-[12px] text-[#ff4842]">{errors.address}</p>
          )}
        </div>

        {/* Order Notes */}
        <div className="relative">
          <label
            htmlFor="lp-customerNote"
            className="pointer-events-none absolute -top-2 left-3 z-10 bg-white px-1 leading-none font-medium text-neutral-500"
          >
            <span className="text-[12px] lg:text-[13px]">Order Notes</span>{" "}
            <span className="text-[10px] lg:text-[11px]">(Optional)</span>
          </label>
          <div className="flex min-h-[63px] items-start gap-2.5 rounded-lg border border-neutral-500 bg-white px-3.5 py-3 transition-shadow focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
            <NotePencilIcon className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
            <textarea
              id="lp-customerNote"
              name="customerNote"
              rows={2}
              value={values.customerNote}
              onChange={(e) => onChange("customerNote", e.target.value)}
              placeholder="Share your notes"
              className="w-full resize-none bg-transparent text-[14px] text-[#212b36] placeholder:text-neutral-400 focus:outline-none lg:text-[15px]"
            />
          </div>
        </div>
      </div>
    </div>
  );
});
