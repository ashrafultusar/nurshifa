"use client";

import React, { useState } from "react";
import { updateTrackingSettingsAction } from "@/action/settings.actions";
import type { AdminSettingsConfig } from "@/db/store";

interface TrackingManagerProps {
  settings: AdminSettingsConfig;
  onSettingsUpdated: (updated: AdminSettingsConfig) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function TrackingManager({
  settings,
  onSettingsUpdated,
  onNotify,
}: TrackingManagerProps) {
  const [metaPixelId, setMetaPixelId] = useState(settings.metaPixelId);
  const [metaPixelEnabled, setMetaPixelEnabled] = useState(
    settings.metaPixelEnabled
  );
  const [metaCapiToken, setMetaCapiToken] = useState(settings.metaCapiToken);
  const [metaTestEventCode, setMetaTestEventCode] = useState(
    settings.metaTestEventCode
  );
  const [showCapiToken, setShowCapiToken] = useState(false);

  const [gtmId, setGtmId] = useState(settings.gtmId);
  const [gtmEnabled, setGtmEnabled] = useState(settings.gtmEnabled);

  const [ga4MeasurementId, setGa4MeasurementId] = useState(
    settings.ga4MeasurementId
  );
  const [ga4Enabled, setGa4Enabled] = useState(settings.ga4Enabled);

  const [tiktokPixelId, setTiktokPixelId] = useState(settings.tiktokPixelId);
  const [tiktokPixelEnabled, setTiktokPixelEnabled] = useState(
    settings.tiktokPixelEnabled
  );

  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const data = await updateTrackingSettingsAction({
        metaPixelId: metaPixelId.trim(),
        metaPixelEnabled,
        metaCapiToken: metaCapiToken.trim(),
        metaTestEventCode: metaTestEventCode.trim(),
        gtmId: gtmId.trim(),
        gtmEnabled,
        ga4MeasurementId: ga4MeasurementId.trim(),
        ga4Enabled,
        tiktokPixelId: tiktokPixelId.trim(),
        tiktokPixelEnabled,
      });
      if (!data.ok || !data.settings) {
        onNotify(data.error ?? "Failed to save tracking settings", "error");
        return;
      }
      onSettingsUpdated(data.settings);
      onNotify("Pixel & GTM tracking settings saved and published live!");
    } catch {
      onNotify("Network error while saving tracking settings", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#dfe3e8] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[17px] font-bold text-[#212b36]">
            Pixel &amp; Google Tag Manager Setup
          </h2>
          <p className="mt-0.5 text-[12px] text-[#637381]">
            Paste your Pixel IDs or GTM Container ID below. Storefront automatically fires{" "}
            <code className="font-semibold text-[#159758]">PageView</code>,{" "}
            <code className="font-semibold text-[#159758]">ViewContent</code>,{" "}
            <code className="font-semibold text-[#159758]">InitiateCheckout</code>, and{" "}
            <code className="font-semibold text-[#159758]">Purchase (BDT)</code>.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10 shrink-0 cursor-pointer rounded-lg bg-[#159758] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Tracking Tags"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Meta (Facebook) Pixel + CAPI */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#f4f6f8] pb-3.5">
            <div>
              <h3 className="text-[15px] font-bold text-[#212b36]">
                Meta (Facebook) Pixel &amp; CAPI
              </h3>
              <p className="text-[11px] text-[#637381]">
                Browser Pixel + Server-Side Purchase Deduplication
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-bold text-[#212b36]">
              <input
                type="checkbox"
                checked={metaPixelEnabled}
                onChange={(e) => setMetaPixelEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#159758]"
              />
              Enable
            </label>
          </div>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#212b36]">
                Meta Pixel ID
              </label>
              <input
                type="text"
                value={metaPixelId}
                onChange={(e) => setMetaPixelId(e.target.value)}
                placeholder="e.g. 123456789012345"
                className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-[12px] font-semibold text-[#212b36]">
                  Conversions API (CAPI) Access Token{" "}
                  <span className="font-normal text-[#637381]">(Optional)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowCapiToken((v) => !v)}
                  className="cursor-pointer text-[11px] font-semibold text-[#159758]"
                >
                  {showCapiToken ? "Hide" : "Show"}
                </button>
              </div>
              <input
                type={showCapiToken ? "text" : "password"}
                value={metaCapiToken}
                onChange={(e) => setMetaCapiToken(e.target.value)}
                placeholder="EAAG..."
                className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#212b36]">
                Meta Test Event Code{" "}
                <span className="font-normal text-[#637381]">(Optional)</span>
              </label>
              <input
                type="text"
                value={metaTestEventCode}
                onChange={(e) => setMetaTestEventCode(e.target.value)}
                placeholder="e.g. TEST12345"
                className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Google Tag Manager (GTM) */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#f4f6f8] pb-3.5">
            <div>
              <h3 className="text-[15px] font-bold text-[#212b36]">
                Google Tag Manager (GTM)
              </h3>
              <p className="text-[11px] text-[#637381]">
                Pushes GA4-compatible dataLayer ecommerce events
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-bold text-[#212b36]">
              <input
                type="checkbox"
                checked={gtmEnabled}
                onChange={(e) => setGtmEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#159758]"
              />
              Enable
            </label>
          </div>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#212b36]">
                GTM Container ID
              </label>
              <input
                type="text"
                value={gtmId}
                onChange={(e) => setGtmId(e.target.value)}
                placeholder="e.g. GTM-XXXXXXX"
                className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] uppercase focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3 text-[12px] text-[#637381]">
              <p className="font-semibold text-[#212b36]">
                DataLayer Events Fired Automatically:
              </p>
              <ul className="mt-1.5 space-y-1">
                <li>
                  • <code className="text-[#159758]">view_item</code> — Page load
                </li>
                <li>
                  • <code className="text-[#159758]">begin_checkout</code> — Customer starts filling form
                </li>
                <li>
                  • <code className="text-[#159758]">purchase</code> — Order confirmed with Order ID &amp; BDT total
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Google Analytics 4 */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#f4f6f8] pb-3.5">
            <div>
              <h3 className="text-[15px] font-bold text-[#212b36]">
                Google Analytics 4 (GA4)
              </h3>
              <p className="text-[11px] text-[#637381]">
                Direct gtag.js measurement (if not using GTM)
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-bold text-[#212b36]">
              <input
                type="checkbox"
                checked={ga4Enabled}
                onChange={(e) => setGa4Enabled(e.target.checked)}
                className="h-4 w-4 accent-[#159758]"
              />
              Enable
            </label>
          </div>

          <div className="mt-4">
            <label className="block text-[12px] font-semibold text-[#212b36]">
              GA4 Measurement ID
            </label>
            <input
              type="text"
              value={ga4MeasurementId}
              onChange={(e) => setGa4MeasurementId(e.target.value)}
              placeholder="e.g. G-XXXXXXXXXX"
              className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] uppercase focus:border-[#159758] focus:outline-none"
            />
          </div>
        </div>

        {/* TikTok Pixel */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#f4f6f8] pb-3.5">
            <div>
              <h3 className="text-[15px] font-bold text-[#212b36]">
                TikTok Pixel
              </h3>
              <p className="text-[11px] text-[#637381]">
                Fires ViewContent, InitiateCheckout &amp; CompletePayment
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-bold text-[#212b36]">
              <input
                type="checkbox"
                checked={tiktokPixelEnabled}
                onChange={(e) => setTiktokPixelEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#159758]"
              />
              Enable
            </label>
          </div>

          <div className="mt-4">
            <label className="block text-[12px] font-semibold text-[#212b36]">
              TikTok Pixel ID
            </label>
            <input
              type="text"
              value={tiktokPixelId}
              onChange={(e) => setTiktokPixelId(e.target.value)}
              placeholder="e.g. CXXXXXXXXXXXXXXX"
              className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] uppercase focus:border-[#159758] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
