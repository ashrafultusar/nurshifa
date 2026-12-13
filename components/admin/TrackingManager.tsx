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

  const [saving, setSaving] = useState(false);

  const handleMetaIdChange = (val: string) => {
    const wasEmpty = !metaPixelId.trim();
    setMetaPixelId(val);
    // Auto-enable when client pastes their Pixel ID so it works right after saving
    if (wasEmpty && val.trim().length > 0) {
      setMetaPixelEnabled(true);
    } else if (!val.trim()) {
      setMetaPixelEnabled(false);
    }
  };

  const handleGtmIdChange = (val: string) => {
    const wasEmpty = !gtmId.trim();
    setGtmId(val);
    // Auto-enable when client pastes their GTM ID so it works right after saving
    if (wasEmpty && val.trim().length > 0) {
      setGtmEnabled(true);
    } else if (!val.trim()) {
      setGtmEnabled(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const data = await updateTrackingSettingsAction({
        metaPixelId: metaPixelId.trim(),
        metaPixelEnabled: metaPixelEnabled && Boolean(metaPixelId.trim()),
        metaCapiToken: metaCapiToken.trim(),
        metaTestEventCode: metaTestEventCode.trim(),
        gtmId: gtmId.trim(),
        gtmEnabled: gtmEnabled && Boolean(gtmId.trim()),
      });
      if (!data.ok || !data.settings) {
        onNotify(data.error ?? "Failed to save tracking settings", "error");
        return;
      }
      setMetaPixelEnabled(data.settings.metaPixelEnabled);
      setGtmEnabled(data.settings.gtmEnabled);
      onSettingsUpdated(data.settings);
      onNotify("Meta Pixel & GTM tracking settings saved and published live!");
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
          <h2 className="text-[19px] font-bold text-[#212b36]">
            Meta Pixel &amp; Google Tag Manager Setup
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[#637381]">
            Just paste your Meta Pixel ID or GTM Container ID and click Save — tracking activates automatically for{" "}
            <code className="font-semibold text-[#159758]">PageView</code>,{" "}
            <code className="font-semibold text-[#159758]">ViewContent</code>,{" "}
            <code className="font-semibold text-[#159758]">InitiateCheckout</code>, and{" "}
            <code className="font-semibold text-[#159758]">Purchase (BDT)</code>.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10.5 shrink-0 cursor-pointer rounded-lg bg-[#159758] px-5 text-[14.5px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Pixel & GTM"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Meta (Facebook) Pixel + CAPI */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#f4f6f8] pb-3.5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[17px] font-bold text-[#212b36]">
                  Meta (Facebook) Pixel &amp; CAPI
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                    metaPixelEnabled && metaPixelId.trim()
                      ? "bg-[#00ab551f] text-[#007b55]"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {metaPixelEnabled && metaPixelId.trim() ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="text-[13px] text-[#637381]">
                Browser Pixel + Server-Side Purchase Deduplication
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-[#212b36]">
              <input
                type="checkbox"
                checked={metaPixelEnabled}
                onChange={(e) => setMetaPixelEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#159758]"
              />
              Enable
            </label>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-[14px] font-semibold text-[#212b36]">
                Meta Pixel ID
              </label>
              <input
                type="text"
                value={metaPixelId}
                onChange={(e) => handleMetaIdChange(e.target.value)}
                placeholder="e.g. 123456789012345"
                className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-[14px] font-semibold text-[#212b36]">
                  Conversions API (CAPI) Access Token{" "}
                  <span className="font-normal text-[#637381]">(Optional)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowCapiToken((v) => !v)}
                  className="cursor-pointer text-[13px] font-semibold text-[#159758]"
                >
                  {showCapiToken ? "Hide" : "Show"}
                </button>
              </div>
              <input
                type={showCapiToken ? "text" : "password"}
                value={metaCapiToken}
                onChange={(e) => setMetaCapiToken(e.target.value)}
                placeholder="EAAG..."
                className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-[#212b36]">
                Meta Test Event Code{" "}
                <span className="font-normal text-[#637381]">(Optional)</span>
              </label>
              <input
                type="text"
                value={metaTestEventCode}
                onChange={(e) => setMetaTestEventCode(e.target.value)}
                placeholder="e.g. TEST12345"
                className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Google Tag Manager (GTM) */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#f4f6f8] pb-3.5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[17px] font-bold text-[#212b36]">
                  Google Tag Manager (GTM)
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                    gtmEnabled && gtmId.trim()
                      ? "bg-[#00ab551f] text-[#007b55]"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {gtmEnabled && gtmId.trim() ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="text-[13px] text-[#637381]">
                Pushes GA4-compatible dataLayer ecommerce events
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-[#212b36]">
              <input
                type="checkbox"
                checked={gtmEnabled}
                onChange={(e) => setGtmEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#159758]"
              />
              Enable
            </label>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-[14px] font-semibold text-[#212b36]">
                GTM Container ID
              </label>
              <input
                type="text"
                value={gtmId}
                onChange={(e) => handleGtmIdChange(e.target.value)}
                placeholder="e.g. GTM-XXXXXXX"
                className="mt-1 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] uppercase focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4 text-[13.5px] text-[#637381]">
              <p className="font-bold text-[#212b36]">
                Meta &amp; GTM Events Fired Automatically:
              </p>
              <ul className="mt-2 space-y-1.5">
                <li>
                  • <code className="font-semibold text-[#159758]">PageView</code> /{" "}
                  <code className="font-semibold text-[#159758]">gtm.js</code> — Every storefront load
                </li>
                <li>
                  • <code className="font-semibold text-[#159758]">ViewContent</code> /{" "}
                  <code className="font-semibold text-[#159758]">view_item</code> — Product view with BDT price
                </li>
                <li>
                  • <code className="font-semibold text-[#159758]">InitiateCheckout</code> /{" "}
                  <code className="font-semibold text-[#159758]">begin_checkout</code> — Customer starts checkout form
                </li>
                <li>
                  • <code className="font-semibold text-[#159758]">Purchase</code> /{" "}
                  <code className="font-semibold text-[#159758]">purchase</code> — Order confirmed with Order ID &amp; CAPI deduplication
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
