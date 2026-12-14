"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DeliveryArea,
  ProductVariant,
  SingleProduct,
  SITE_CONFIG,
} from "@/data/product";
import type { OrderRecord, PublicTrackingConfig, SiteProfileConfig } from "@/db/store";
import {
  CustomerFormErrors,
  CustomerFormValues,
  CustomerInfoForm,
} from "./CustomerInfoForm";
import { DeliveryAreaSelector } from "./DeliveryAreaSelector";
import {
  ChatBubbleIcon,
  CheckBadgeIcon,
  PhoneOutlineIcon,
  ShoppingBagIcon,
  WhatsAppIcon,
} from "./Icons";
import { buildTelHref, buildWhatsAppHref } from "@/lib/validation";
import { OrderSummaryCard } from "./OrderSummaryCard";
import { OrderSuccessModal, SubmittedOrder } from "./OrderSuccessModal";
import { ProductShowcase } from "./ProductShowcase";
import { TrackingScripts, trackStorefrontEvent } from "./TrackingScripts";

interface SingleProductCheckoutProps {
  product: SingleProduct;
  deliveryAreas: DeliveryArea[];
  trackingConfig?: PublicTrackingConfig;
  siteConfig?: SiteProfileConfig;
  descriptionSlot?: React.ReactNode;
}

export function SingleProductCheckout({
  product,
  deliveryAreas,
  trackingConfig,
  siteConfig,
  descriptionSlot,
}: SingleProductCheckoutProps) {
  const defaultVariant =
    product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVariant.id
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedAreaId, setSelectedAreaId] = useState<DeliveryArea["id"]>(
    deliveryAreas[0]?.id ?? "inside-dhaka"
  );
  const [formValues, setFormValues] = useState<CustomerFormValues>({
    fullName: "",
    phone: "",
    address: "",
    customerNote: "",
    website: "",
  });
  const [errors, setErrors] = useState<CustomerFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [mobileValidationMsg, setMobileValidationMsg] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(
    null
  );
  const deviceTokenRef = useRef<string>("");
  const initiatedCheckoutRef = useRef(false);
  const warmedOrderApiRef = useRef(false);

  const warmOrderEndpoint = useCallback(() => {
    if (warmedOrderApiRef.current) return;
    warmedOrderApiRef.current = true;
    void fetch("/api/orders", { method: "HEAD", cache: "no-store" }).catch(
      () => {}
    );
  }, []);

  const convertBanglaDigits = (raw: string): string =>
    raw.replace(/[০-৯]/g, (ch) =>
      String("০১২৩৪৫৬৭৮৯".indexOf(ch))
    );

  const focusCustomerInfoSection = (
    inputId: string,
    preferSectionTop = true
  ) => {
    if (typeof document === "undefined") return;
    const sectionEl = preferSectionTop
      ? document.getElementById("enter-your-info")
      : document.getElementById(inputId);
    const inputEl = document.getElementById(inputId);
    const target = sectionEl ?? inputEl;
    if (!target) return;

    target.scrollIntoView({
      behavior: "smooth",
      block: preferSectionTop ? "start" : "center",
    });

    if (
      inputEl instanceof HTMLInputElement ||
      inputEl instanceof HTMLTextAreaElement
    ) {
      window.setTimeout(() => {
        inputEl.focus({ preventScroll: true });
      }, 320);
    }
  };

  const selectedVariant: ProductVariant =
    product.variants.find((v) => v.id === selectedVariantId && v.inStock) ??
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants.find((v) => v.inStock) ??
    product.variants[0];

  const selectedArea: DeliveryArea =
    deliveryAreas.find((a) => a.id === selectedAreaId) ?? deliveryAreas[0];

  const hotlineDisplay =
    siteConfig?.hotlineDisplay ?? SITE_CONFIG.hotlineDisplay;
  const hotlineHref = siteConfig?.hotlineHref ?? SITE_CONFIG.hotlineHref;
  const callNowHref = siteConfig?.callNowNumber?.trim()
    ? buildTelHref(siteConfig.callNowNumber.trim())
    : hotlineHref;
  const whatsappHref = buildWhatsAppHref(
    siteConfig?.whatsappNumber?.trim() || hotlineDisplay || hotlineHref,
    siteConfig?.whatsappMessage
  );
  const floatingSupportMode =
    siteConfig?.floatingSupportMode === "call" ? "call" : "whatsapp";
  const checkoutButtonLabel =
    siteConfig?.checkoutButtonLabel || "অর্ডার কনফার্ম করুন";
  const callButtonLabel = siteConfig?.callButtonLabel || "Call Now";
  const whatsappButtonLabel = siteConfig?.whatsappButtonLabel || "WhatsApp";
  const contactPromptText =
    siteConfig?.contactPromptText || "সরাসরি কথা বলে অর্ডার করতে যোগাযোগ করুন";

  const resolveClientDeviceToken = (): string => {
    if (deviceTokenRef.current) return deviceTokenRef.current;
    try {
      const storageKey = "nurshifa_device_token";
      let token = window.localStorage.getItem(storageKey) ?? "";
      if (!token) {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "bd";
        const screenSig = `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`;
        const rand =
          typeof window.crypto?.randomUUID === "function"
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        token = `${rand}:${screenSig}:${tz}`;
        window.localStorage.setItem(storageKey, token);
      }
      deviceTokenRef.current = token;
      return token;
    } catch {
      return "";
    }
  };

  useEffect(() => {
    resolveClientDeviceToken();
    trackStorefrontEvent("ViewContent", {
      contentName: product.name,
      variant: selectedVariant.label,
      value: selectedVariant.price,
      quantity: 1,
    });
    // Fire initial ViewContent once on storefront load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savings = Math.max(
    0,
    selectedVariant.originalPrice - selectedVariant.price
  );
  const subtotal = selectedVariant.price * quantity;
  const totalPrice = subtotal + selectedArea.charge;

  const checkoutTrackRef = useRef({
    contentName: product.name,
    variant: selectedVariant.label,
    value: totalPrice,
    quantity,
  });

  useEffect(() => {
    checkoutTrackRef.current = {
      contentName: product.name,
      variant: selectedVariant.label,
      value: totalPrice,
      quantity,
    };
  }, [product.name, selectedVariant.label, totalPrice, quantity]);

  const handleFieldChange = useCallback(
    (field: keyof CustomerFormValues, value: string) => {
      warmOrderEndpoint();
      if (!initiatedCheckoutRef.current && field !== "website" && value.trim()) {
        initiatedCheckoutRef.current = true;
        trackStorefrontEvent("InitiateCheckout", checkoutTrackRef.current);
      }
      setFormValues((prev) => ({ ...prev, [field]: value }));
      setSubmitError(null);
      setMobileValidationMsg(null);
      if (field !== "customerNote" && field !== "website") {
        setErrors((prev) =>
          prev[field] ? { ...prev, [field]: undefined } : prev
        );
      }
    },
    [warmOrderEndpoint]
  );

  const handleCloseSuccessModal = useCallback(() => {
    setSubmittedOrder(null);
    setFormValues({
      fullName: "",
      phone: "",
      address: "",
      customerNote: "",
      website: "",
    });
    setQuantity(1);
  }, []);

  const submitCheckout = async () => {
    if (isSubmitting) return;

    if (!selectedVariant.inStock) {
      const msg = "এই সাইজটি বর্তমানে স্টকে নেই। অনুগ্রহ করে অন্য সাইজ নির্বাচন করুন।";
      setSubmitError(msg);
      setMobileValidationMsg(msg);
      return;
    }

    const nextErrors: CustomerFormErrors = {};
    if (!formValues.fullName.trim()) {
      nextErrors.fullName = "অনুগ্রহ করে আপনার নাম লিখুন";
    }
    const cleanPhone = convertBanglaDigits(formValues.phone).replace(/[\s-]/g, "");
    if (!cleanPhone) {
      nextErrors.phone = "অনুগ্রহ করে আপনার মোবাইল নম্বর লিখুন";
    } else if (!/^(\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      nextErrors.phone = "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01xxxxxxxxx)";
    }
    if (!formValues.address.trim()) {
      nextErrors.address = "অনুগ্রহ করে আপনার ডেলিভারি ঠিকানা লিখুন";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstErrorField = nextErrors.fullName
        ? { id: "lp-fullName", msg: nextErrors.fullName }
        : nextErrors.phone
          ? { id: "lp-phone", msg: nextErrors.phone }
          : { id: "lp-address", msg: nextErrors.address! };
      setMobileValidationMsg(firstErrorField.msg);
      focusCustomerInfoSection(firstErrorField.id, true);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setMobileValidationMsg(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: formValues.fullName.trim(),
          phone: cleanPhone,
          address: formValues.address.trim(),
          notes: formValues.customerNote.trim(),
          variantId: selectedVariant.id,
          quantity,
          deliveryAreaId: selectedArea.id,
          website: formValues.website ?? "",
          deviceToken: resolveClientDeviceToken(),
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        order?: OrderRecord;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok || !data.order) {
        const errText =
          data?.error ?? "অর্ডার সাবমিট করা যায়নি, আবার চেষ্টা করুন।";
        setSubmitError(errText);
        setMobileValidationMsg(errText);
        focusCustomerInfoSection("order-submit-error", false);
        return;
      }

      trackStorefrontEvent("Purchase", {
        eventId: data.order.id,
        contentName: product.name,
        variant: selectedVariant.label,
        value: data.order.total,
        quantity,
      });

      setSubmittedOrder({
        orderNumber: data.order.id,
        customerName: formValues.fullName.trim(),
        phone: cleanPhone,
        address: formValues.address.trim(),
        notes: formValues.customerNote.trim(),
        productName: product.name,
        variantLabel: selectedVariant.label,
        quantity,
        deliveryLabel: selectedArea.label,
        deliveryEstimate: selectedArea.estimatedDays,
        deliveryCharge: data.order.deliveryCharge ?? selectedArea.charge,
        subtotal: data.order.subtotal ?? subtotal,
        total: data.order.total,
      });
    } catch {
      const errText = "নেটওয়ার্ক সমস্যা হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন।";
      setSubmitError(errText);
      setMobileValidationMsg(errText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitCheckout();
  };

  return (
    <main className="w-full flex-1 bg-[#f1f9f3]">
      {trackingConfig && <TrackingScripts config={trackingConfig} />}
      <div className="mx-auto max-w-[1440px] lg:pt-6 lg:pr-6 lg:pb-16 lg:pl-20">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(620px,3fr)] lg:items-start lg:gap-x-5">
          {/* Left Column: Square Product Image / Gallery */}
          <ProductShowcase
            image={product.image}
            images={product.images}
            name={product.name}
          />

          {/* Right Column: Checkout Card */}
          <section className="relative order-2 mx-4 mt-3 rounded-2xl border border-[#dfe3e8] bg-white px-4 pt-6 pb-8 shadow-sm sm:mx-6 sm:px-6 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:mt-0 lg:border-0 lg:p-7 lg:shadow-lp-card">
            <form
              id="order-form"
              noValidate
              onFocus={warmOrderEndpoint}
              onSubmit={handleSubmit}
              className="flex flex-col gap-7 md:flex-row md:gap-7"
            >
              {/* Form Left: Product Info, Variant, Qty & Customer Info */}
              <div className="md:flex-1">
                <h1 className="ff-georgia text-[18px] leading-[28px] font-bold text-[#212b36] md:text-[24px] md:leading-[34px] lg:text-[30px] lg:leading-[40px] xl:text-[34px] xl:leading-[46px]">
                  {product.name}
                </h1>

                <p className="mt-2 text-[14px] leading-[22px] font-bold text-[#212b36] lg:text-[16px] lg:leading-[25px]">
                  {product.subtitle}
                </p>

                {/* Price Row */}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-[24px] leading-[36px] font-bold text-[#159758] lg:text-[32px] lg:leading-[42px]">
                    ৳{selectedVariant.price.toLocaleString("en-US")}
                  </span>
                  <span className="text-[12px] leading-[18px] text-[#919eab] line-through lg:text-[18px] lg:leading-[26px]">
                    ৳{selectedVariant.originalPrice.toLocaleString("en-US")}
                  </span>
                  {savings > 0 && (
                    <span className="rounded-md bg-[#00ab5529] px-2 py-0.5 text-[12px] leading-[18px] font-bold text-[#007b55] lg:px-2.5 lg:py-1 lg:text-[13px]">
                      Save ৳{savings.toLocaleString("en-US")}
                    </span>
                  )}
                </div>

                {/* Select Size */}
                <div className="mt-5">
                  <h2 className="text-[14px] font-semibold text-[#212b36] lg:text-[15px]">
                    Select Size
                  </h2>
                  <div
                    role="radiogroup"
                    aria-label="Select Size"
                    className="mt-2.5 flex flex-wrap gap-3"
                  >
                    {product.variants.map((variant) => {
                      const isSelected = variant.id === selectedVariant.id;
                      const outOfStock = !variant.inStock;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          disabled={outOfStock}
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`relative h-8 min-w-[74px] rounded-lg border px-[18px] text-[12px] font-bold transition-all lg:h-9 lg:text-[13px] ${
                            outOfStock
                              ? "cursor-not-allowed border-[#ff4842]/30 bg-[#ff4842]/10 text-[#b71d18] opacity-75"
                              : isSelected
                                ? "cursor-pointer border-[#159758] bg-[#00ab5529] text-[#159758]"
                                : "cursor-pointer border-[rgba(145,158,171,0.48)] bg-white text-[#212b36] hover:border-[#212b36]"
                          }`}
                        >
                          {variant.label}
                          {outOfStock ? " (Out)" : ""}
                          {isSelected && !outOfStock && (
                            <span className="absolute -top-1.5 -right-1.5">
                              <CheckBadgeIcon size="sm" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div className="mt-4 flex h-[50px] items-center justify-between rounded-lg border border-[rgba(145,158,171,0.32)] bg-white px-4 lg:h-[54px]">
                  <span className="text-[14px] font-semibold text-[#212b36] lg:text-[15px]">
                    Quantity
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="shadow-qty-btn inline-flex h-[34px] w-9 cursor-pointer items-center justify-center rounded-md bg-white text-[18px] font-semibold text-[#212b36] transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-7 text-center text-[15px] font-bold text-[#159758] lg:text-[16px]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="shadow-qty-btn inline-flex h-[34px] w-9 cursor-pointer items-center justify-center rounded-md bg-white text-[18px] font-semibold text-[#159758] transition-colors hover:bg-[#f1f9f3]"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Customer Info Fields */}
                <CustomerInfoForm
                  values={formValues}
                  errors={errors}
                  onChange={handleFieldChange}
                />
              </div>

              {/* Form Right: Delivery Area, Order Summary & Confirm CTA */}
              <div className="flex flex-col md:w-2/5 md:min-w-[270px]">
                <DeliveryAreaSelector
                  areas={deliveryAreas}
                  selectedAreaId={selectedArea.id}
                  onSelect={setSelectedAreaId}
                />

                <div className="mt-5">
                  <OrderSummaryCard
                    productName={product.name}
                    productImage={product.image}
                    variant={selectedVariant}
                    quantity={quantity}
                    deliveryCharge={selectedArea.charge}
                    privacyNoticeText={siteConfig?.privacyNoticeText}
                  />
                </div>

                {submitError && (
                  <p
                    id="order-submit-error"
                    role="alert"
                    className="mt-4 rounded-lg border border-[#ff4842]/30 bg-[#ff4842]/10 px-3 py-2 text-[12px] font-medium text-[#b71d18]"
                  >
                    {submitError}
                  </p>
                )}

                {/* Desktop Submit CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedVariant.inStock}
                  className="shadow-lp-button btn-shake mt-8 hidden h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[32px] bg-[#159758] px-6 text-[16px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:cursor-not-allowed disabled:opacity-70 lg:inline-flex lg:text-[17px]"
                >
                  <ShoppingBagIcon className="h-5 w-5" />
                  <span>
                    {isSubmitting
                      ? "প্রসেস হচ্ছে..."
                      : !selectedVariant.inStock
                        ? "স্টক শেষ"
                        : checkoutButtonLabel}
                  </span>
                </button>

                {/* Direct Contact Buttons (Below Confirm on lg, below Summary on md/sm) */}
                <div className="mt-5 lg:mt-3">
                  <p className="mb-2 text-center text-[12px] font-medium text-[#637381] lg:hidden">
                    {contactPromptText}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={callNowHref}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-[32px] bg-[#2563eb] px-3 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#1d4ed8] lg:text-[14px]"
                    >
                      <PhoneOutlineIcon className="h-4 w-4 shrink-0 text-white" />
                      <span>{callButtonLabel}</span>
                    </a>

                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-[32px] bg-[#16a34a] px-3 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#15803d] lg:text-[14px]"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0 text-white" />
                      <span>{whatsappButtonLabel}</span>
                    </a>
                  </div>
                </div>
              </div>
            </form>
          </section>
        </div>

        {/* Full-Width Product Description Below (Server-Rendered Slot) */}
        {descriptionSlot}
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#dfe3e8] bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(33,43,54,0.08)] lg:hidden">
        {mobileValidationMsg && (
          <div
            role="alert"
            className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#ff4842]/30 bg-[#ff4842]/10 px-3 py-1.5 text-[12px] font-semibold text-[#b71d18]"
          >
            <span>{mobileValidationMsg}</span>
            <button
              type="button"
              onClick={() => setMobileValidationMsg(null)}
              aria-label="Dismiss error"
              className="shrink-0 font-bold"
            >
              ×
            </button>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[14px] font-medium text-[#212b36]">
              Total:
            </span>
            <span className="text-[18px] font-bold text-[#159758]">
              ৳{totalPrice.toLocaleString("en-US")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void submitCheckout()}
            disabled={isSubmitting || !selectedVariant.inStock}
            className="shadow-lp-button btn-shake inline-flex h-11 flex-1 max-w-[225px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#159758] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <ShoppingBagIcon className="h-5 w-5" />
            <span>
              {isSubmitting
                ? "প্রসেস হচ্ছে..."
                : !selectedVariant.inStock
                  ? "স্টক শেষ"
                  : checkoutButtonLabel}
            </span>
          </button>
        </div>
      </div>

      {/* Floating Support Bubble (Desktop: WhatsApp or Call controlled from Admin) */}
      <a
        href={floatingSupportMode === "whatsapp" ? whatsappHref : hotlineHref}
        target={floatingSupportMode === "whatsapp" ? "_blank" : undefined}
        rel={
          floatingSupportMode === "whatsapp" ? "noopener noreferrer" : undefined
        }
        aria-label={
          floatingSupportMode === "whatsapp"
            ? "Chat on WhatsApp"
            : "Customer support hotline"
        }
        title={
          floatingSupportMode === "whatsapp"
            ? "Chat on WhatsApp"
            : `Call ${hotlineDisplay}`
        }
        className="fixed right-5 bottom-5 z-30 hidden h-13 w-13 items-center justify-center rounded-full bg-[#159758] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#007b55] lg:inline-flex"
      >
        {floatingSupportMode === "whatsapp" ? (
          <WhatsAppIcon className="h-6 w-6" />
        ) : (
          <ChatBubbleIcon className="h-6 w-6" />
        )}
      </a>

      {/* Order Confirmation Modal (Lazy-loaded on demand) */}
      {submittedOrder && (
        <OrderSuccessModal
          order={submittedOrder}
          hotlineHref={hotlineHref}
          whatsappHref={whatsappHref}
          successTitle={siteConfig?.orderSuccessTitle}
          successSubtitle={siteConfig?.orderSuccessSubtitle}
          onClose={handleCloseSuccessModal}
        />
      )}
    </main>
  );
}
