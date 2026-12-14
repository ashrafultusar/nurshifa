"use client";

import React, { useState } from "react";
import Image from "next/image";
import { updateSiteProfileAction } from "@/action/settings.actions";
import { uploadImagesDirectToCloudinary } from "@/lib/client-upload";
import { shouldSkipNextImageOptimization } from "@/lib/image-seo";
import type { AdminSettingsConfig } from "@/db/store";
import { BrandLogo } from "@/components/user/Icons";

interface SiteProfileManagerProps {
  settings: AdminSettingsConfig;
  onSettingsUpdated: (updated: AdminSettingsConfig) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

const DEFAULT_SOCIAL_NAMES = ["Facebook", "Instagram", "LinkedIn", "YouTube"];

export function SiteProfileManager({
  settings,
  onSettingsUpdated,
  onNotify,
}: SiteProfileManagerProps) {
  const [brandName, setBrandName] = useState(settings.brandName);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl ?? "");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [tagline, setTagline] = useState(settings.tagline);
  const [hotlineDisplay, setHotlineDisplay] = useState(settings.hotlineDisplay);
  const [callNowNumber, setCallNowNumber] = useState(
    settings.callNowNumber ?? ""
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings.whatsappNumber ?? ""
  );
  const [whatsappMessage, setWhatsappMessage] = useState(
    settings.whatsappMessage ?? ""
  );
  const [floatingSupportMode, setFloatingSupportMode] = useState<
    "call" | "whatsapp"
  >(settings.floatingSupportMode === "call" ? "call" : "whatsapp");
  const [headerOrderLabel, setHeaderOrderLabel] = useState(
    settings.headerOrderLabel ?? "Order Now"
  );
  const [checkoutButtonLabel, setCheckoutButtonLabel] = useState(
    settings.checkoutButtonLabel ?? "অর্ডার কনফার্ম করুন"
  );
  const [callButtonLabel, setCallButtonLabel] = useState(
    settings.callButtonLabel ?? "Call Now"
  );
  const [whatsappButtonLabel, setWhatsappButtonLabel] = useState(
    settings.whatsappButtonLabel ?? "WhatsApp"
  );
  const [contactPromptText, setContactPromptText] = useState(
    settings.contactPromptText ?? "সরাসরি কথা বলে অর্ডার করতে যোগাযোগ করুন"
  );
  const [privacyNoticeText, setPrivacyNoticeText] = useState(
    settings.privacyNoticeText ??
      "Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy."
  );
  const [orderSuccessTitle, setOrderSuccessTitle] = useState(
    settings.orderSuccessTitle ??
      "ধন্যবাদ! আপনার অর্ডারটি সফলভাবে সম্পন্ন হয়েছে"
  );
  const [orderSuccessSubtitle, setOrderSuccessSubtitle] = useState(
    settings.orderSuccessSubtitle ??
      "আমাদের প্রতিনিধি শীঘ্রই কল করে আপনার অর্ডারটি কনফার্ম করবেন।"
  );
  const [quickLinks, setQuickLinks] = useState<
    Array<{ label: string; href: string }>
  >(settings.quickLinks ?? []);
  const [supportLinks, setSupportLinks] = useState<
    Array<{ label: string; href: string }>
  >(settings.supportLinks ?? []);
  const [email, setEmail] = useState(settings.email);
  const [address, setAddress] = useState(settings.address);
  const [addressHref, setAddressHref] = useState(settings.addressHref ?? "");
  const [copyright, setCopyright] = useState(settings.copyright);

  const [telesalesText, setTelesalesText] = useState(
    (settings.telesalesNumbers ?? []).map((n) => n.display).join(", ")
  );

  const [socials, setSocials] = useState<Array<{ name: string; href: string }>>(
    () =>
      DEFAULT_SOCIAL_NAMES.map((name) => {
        const match = (settings.socials ?? []).find(
          (s) => s.name.toLowerCase() === name.toLowerCase()
        );
        return { name, href: match?.href ?? "" };
      })
  );

  const [trustSignals, setTrustSignals] = useState(
    settings.trustSignals ?? [
      { id: "natural" as const, label: "100% Natural", xlOnly: false },
      { id: "cod" as const, label: "Cash on Delivery", xlOnly: false },
      { id: "delivery" as const, label: "Fast Delivery", xlOnly: false },
      {
        id: "trusted" as const,
        label: "Trusted by 10,000+ Customers",
        xlOnly: true,
      },
    ]
  );

  const [saving, setSaving] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingLogo(true);
    try {
      const res = await uploadImagesDirectToCloudinary([file], "nurshifa/logo");
      if (!res.ok || res.urls.length === 0) {
        onNotify(res.error ?? "Logo upload failed", "error");
        return;
      }
      setLogoUrl(res.urls[0]);
      onNotify("Logo uploaded to Cloudinary — click Save to publish!");
    } catch {
      onNotify("Network error while uploading logo", "error");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    const parsedTelesales = telesalesText
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((display) => ({ display }));

    try {
      const data = await updateSiteProfileAction({
        brandName: brandName.trim(),
        logoUrl: logoUrl.trim(),
        tagline: tagline.trim(),
        hotlineDisplay: hotlineDisplay.trim(),
        callNowNumber: callNowNumber.trim(),
        whatsappNumber: whatsappNumber.trim(),
        whatsappMessage: whatsappMessage.trim(),
        floatingSupportMode,
        headerOrderLabel: headerOrderLabel.trim(),
        checkoutButtonLabel: checkoutButtonLabel.trim(),
        callButtonLabel: callButtonLabel.trim(),
        whatsappButtonLabel: whatsappButtonLabel.trim(),
        contactPromptText: contactPromptText.trim(),
        privacyNoticeText: privacyNoticeText.trim(),
        orderSuccessTitle: orderSuccessTitle.trim(),
        orderSuccessSubtitle: orderSuccessSubtitle.trim(),
        telesalesNumbers: parsedTelesales,
        email: email.trim(),
        address: address.trim(),
        addressHref: addressHref.trim(),
        copyright: copyright.trim(),
        quickLinks: quickLinks
          .map((l) => ({ label: l.label.trim(), href: l.href.trim() || "#" }))
          .filter((l) => l.label.length > 0),
        supportLinks: supportLinks
          .map((l) => ({ label: l.label.trim(), href: l.href.trim() || "#" }))
          .filter((l) => l.label.length > 0),
        socials: socials
          .map((s) => ({ name: s.name, href: s.href.trim() }))
          .filter((s) => s.href.length > 0),
        trustSignals,
      });
      if (!data.ok || !data.settings) {
        onNotify(data.error ?? "Failed to update site profile", "error");
        return;
      }
      onSettingsUpdated(data.settings);
      onNotify(
        "Logo, brand, contact info, telesales & social links saved to MongoDB!"
      );
    } catch {
      onNotify("Network error while saving site profile", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 rounded-xl border border-[#dfe3e8] bg-white p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#f4f6f8] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[19px] font-bold text-[#212b36]">
            Site Logo, Brand &amp; Contact Information
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[#637381]">
            Storefront logo, header hotline, telesales numbers, support email, office address, map link, trust badges &amp; social links — live in MongoDB &amp; SEO Schema.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10.5 shrink-0 cursor-pointer rounded-lg bg-[#159758] px-5 text-[14.5px] font-bold text-white hover:bg-[#007b55] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Logo & Contact Info"}
        </button>
      </div>

      {/* Storefront Logo Manager */}
      <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-bold text-[#212b36]">
              Storefront Logo (Header, Footer &amp; SEO Schema)
            </h3>
            <p className="text-[13px] text-[#637381]">
              Upload PNG, JPG, WEBP, AVIF, or SVG (transparent PNG/SVG recommended), or reset to the built-in vector mark.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#159758] bg-[#00ab551f] px-4 text-[13.5px] font-bold text-[#007b55] hover:bg-[#00ab5529]">
              <span>{uploadingLogo ? "Uploading..." : "Upload New Logo"}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingLogo}
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            {logoUrl.trim() && (
              <button
                type="button"
                onClick={() => setLogoUrl("")}
                className="h-9 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 px-3 text-[12px] font-semibold text-amber-800 hover:bg-amber-100"
              >
                Use Default SVG Logo
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 min-w-[200px] items-center justify-center rounded-xl border border-dashed border-[#dfe3e8] bg-white px-4">
            {logoUrl.trim() ? (
              <Image
                src={logoUrl.trim()}
                alt={`${brandName || "Nurshifa"} Logo`}
                width={180}
                height={48}
                sizes="180px"
                quality={85}
                loading="eager"
                decoding="async"
                unoptimized={shouldSkipNextImageOptimization(logoUrl.trim())}
                className="h-11 w-auto max-w-[180px] object-contain"
              />
            ) : (
              <BrandLogo size="md" brandName={brandName || "Nurshifa"} />
            )}
          </div>

          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-[#637381]">
              Custom Logo URL (Leave empty to use default SVG logo)
            </label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/... or /images/logo.png"
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[12px] text-[#212b36] focus:border-[#159758] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Contact & Brand Basics */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Brand / Store Name
          </label>
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Customer Support / Hotline Phone
          </label>
          <input
            type="text"
            required
            value={hotlineDisplay}
            onChange={(e) => setHotlineDisplay(e.target.value)}
            placeholder="09613-821489 or +88017..."
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Call Now Button Phone (Optional — uses Hotline if blank)
          </label>
          <input
            type="text"
            value={callNowNumber}
            onChange={(e) => setCallNowNumber(e.target.value)}
            placeholder="017xxxxxxxx or leave blank for Hotline"
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            WhatsApp Number (Optional — uses Hotline if blank)
          </label>
          <input
            type="text"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="017xxxxxxxx or https://wa.me/88017..."
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            WhatsApp Pre-filled Message (Optional)
          </label>
          <input
            type="text"
            value={whatsappMessage}
            onChange={(e) => setWhatsappMessage(e.target.value)}
            placeholder="আসসালামু আলাইকুম, আমি অর্ডার করতে চাই।"
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Desktop Floating Bubble Action
          </label>
          <select
            value={floatingSupportMode}
            onChange={(e) =>
              setFloatingSupportMode(
                e.target.value === "call" ? "call" : "whatsapp"
              )
            }
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] bg-white px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          >
            <option value="whatsapp">Open WhatsApp Chat</option>
            <option value="call">Call Hotline Number</option>
          </select>
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Support Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Telesales Numbers (Comma separated)
          </label>
          <input
            type="text"
            value={telesalesText}
            onChange={(e) => setTelesalesText(e.target.value)}
            placeholder="09610-952952, 09610-953953"
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Office Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14px] font-semibold text-[#212b36]">
            Google Maps URL (Optional — auto-built from address if blank)
          </label>
          <input
            type="url"
            value={addressHref}
            onChange={(e) => setAddressHref(e.target.value)}
            placeholder="https://maps.google.com/?q=..."
            className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>
      </div>

      {/* Header Trust Signals */}
      <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
        <h3 className="text-[13px] font-bold text-[#212b36]">
          Header Trust Signals (Desktop Top Bar)
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {trustSignals.map((signal, idx) => (
            <div key={signal.id}>
              <label className="block text-[11px] font-semibold text-[#637381] uppercase">
                Badge {idx + 1} ({signal.id})
              </label>
              <input
                type="text"
                value={signal.label}
                onChange={(e) => {
                  const next = [...trustSignals];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setTrustSignals(next);
                }}
                className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Storefront Buttons & Checkout Copy */}
      <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
        <h3 className="text-[13px] font-bold text-[#212b36]">
          Storefront Buttons, Checkout Labels &amp; Order Success Messages
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Header Hotline Label
            </label>
            <input
              type="text"
              value={headerOrderLabel}
              onChange={(e) => setHeaderOrderLabel(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Confirm Order Button Label
            </label>
            <input
              type="text"
              value={checkoutButtonLabel}
              onChange={(e) => setCheckoutButtonLabel(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Call Now Button Label
            </label>
            <input
              type="text"
              value={callButtonLabel}
              onChange={(e) => setCallButtonLabel(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              WhatsApp Button Label
            </label>
            <input
              type="text"
              value={whatsappButtonLabel}
              onChange={(e) => setWhatsappButtonLabel(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Mobile/Tablet Contact Prompt (Above Call/WhatsApp)
            </label>
            <input
              type="text"
              value={contactPromptText}
              onChange={(e) => setContactPromptText(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Order Success Modal Title
            </label>
            <input
              type="text"
              value={orderSuccessTitle}
              onChange={(e) => setOrderSuccessTitle(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Order Success Modal Subtitle
            </label>
            <input
              type="text"
              value={orderSuccessSubtitle}
              onChange={(e) => setOrderSuccessSubtitle(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#637381]">
              Privacy Disclaimer (Under Order Summary)
            </label>
            <input
              type="text"
              value={privacyNoticeText}
              onChange={(e) => setPrivacyNoticeText(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
            />
          </div>
        </div>
      </div>

      {/* Footer Quick Links & Support Links */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold text-[#212b36]">
              Footer Quick Links
            </h3>
            <button
              type="button"
              onClick={() =>
                setQuickLinks((prev) => [
                  ...prev,
                  { label: "", href: "#order-form" },
                ])
              }
              className="cursor-pointer rounded-md border border-[#159758] px-2.5 py-1 text-[11px] font-bold text-[#159758] hover:bg-[#00ab551f]"
            >
              + Add Link
            </button>
          </div>
          <div className="space-y-2">
            {quickLinks.map((link, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={link.label}
                  placeholder="Label"
                  onChange={(e) => {
                    const next = [...quickLinks];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setQuickLinks(next);
                  }}
                  className="h-8.5 w-1/2 rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
                />
                <input
                  type="text"
                  value={link.href}
                  placeholder="#order-form or https://..."
                  onChange={(e) => {
                    const next = [...quickLinks];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setQuickLinks(next);
                  }}
                  className="h-8.5 w-1/2 rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setQuickLinks((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="h-8.5 shrink-0 cursor-pointer rounded-lg bg-rose-50 px-2 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold text-[#212b36]">
              Footer Support Links
            </h3>
            <button
              type="button"
              onClick={() =>
                setSupportLinks((prev) => [
                  ...prev,
                  { label: "", href: "#order-form" },
                ])
              }
              className="cursor-pointer rounded-md border border-[#159758] px-2.5 py-1 text-[11px] font-bold text-[#159758] hover:bg-[#00ab551f]"
            >
              + Add Link
            </button>
          </div>
          <div className="space-y-2">
            {supportLinks.map((link, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={link.label}
                  placeholder="Label"
                  onChange={(e) => {
                    const next = [...supportLinks];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSupportLinks(next);
                  }}
                  className="h-8.5 w-1/2 rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
                />
                <input
                  type="text"
                  value={link.href}
                  placeholder="#privacy-notice or https://..."
                  onChange={(e) => {
                    const next = [...supportLinks];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setSupportLinks(next);
                  }}
                  className="h-8.5 w-1/2 rounded-lg border border-[#dfe3e8] bg-white px-2.5 text-[12px] text-[#212b36]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSupportLinks((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="h-8.5 shrink-0 cursor-pointer rounded-lg bg-rose-50 px-2 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Social Links */}
      <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
        <h3 className="text-[13px] font-bold text-[#212b36]">
          Social Media Profiles (Used in Footer &amp; SEO Organization Schema)
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {socials.map((social, idx) => (
            <div key={social.name}>
              <label className="block text-[11px] font-semibold text-[#637381]">
                {social.name} URL
              </label>
              <input
                type="url"
                value={social.href}
                onChange={(e) => {
                  const next = [...socials];
                  next[idx] = { ...next[idx], href: e.target.value };
                  setSocials(next);
                }}
                placeholder={`https://www.${social.name.toLowerCase()}.com/...`}
                className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[12px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold text-[#212b36]">
          Footer Tagline
        </label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-[12px] font-semibold text-[#212b36]">
          Copyright Text
        </label>
        <input
          type="text"
          value={copyright}
          onChange={(e) => setCopyright(e.target.value)}
          className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
        />
      </div>
    </form>
  );
}
