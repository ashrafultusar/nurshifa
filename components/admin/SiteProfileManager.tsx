"use client";

import React, { useState } from "react";
import { updateSiteProfileAction } from "@/action/settings.actions";
import type { AdminSettingsConfig } from "@/db/store";

interface SiteProfileManagerProps {
  settings: AdminSettingsConfig;
  onSettingsUpdated: (updated: AdminSettingsConfig) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function SiteProfileManager({
  settings,
  onSettingsUpdated,
  onNotify,
}: SiteProfileManagerProps) {
  const [brandName, setBrandName] = useState(settings.brandName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [hotlineDisplay, setHotlineDisplay] = useState(settings.hotlineDisplay);
  const [email, setEmail] = useState(settings.email);
  const [address, setAddress] = useState(settings.address);
  const [copyright, setCopyright] = useState(settings.copyright);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const data = await updateSiteProfileAction({
        brandName: brandName.trim(),
        tagline: tagline.trim(),
        hotlineDisplay: hotlineDisplay.trim(),
        email: email.trim(),
        address: address.trim(),
        copyright: copyright.trim(),
      });
      if (!data.ok || !data.settings) {
        onNotify(data.error ?? "Failed to update site profile", "error");
        return;
      }
      onSettingsUpdated(data.settings);
      onNotify("Site brand & contact settings saved to MongoDB!");
    } catch {
      onNotify("Network error while saving site profile", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 rounded-xl border border-[#dfe3e8] bg-white p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#f4f6f8] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[17px] font-bold text-[#212b36]">
            Site, Brand &amp; Contact Settings
          </h2>
          <p className="mt-0.5 text-[12px] text-[#637381]">
            Header hotline, footer brand info, office location &amp; copyright — loaded dynamically from MongoDB.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10 shrink-0 cursor-pointer rounded-lg bg-[#159758] px-5 text-[13px] font-bold text-white hover:bg-[#007b55] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Site Settings"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-[12px] font-semibold text-[#212b36]">
            Brand Name
          </label>
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#212b36]">
            Hotline / Order Phone
          </label>
          <input
            type="text"
            required
            value={hotlineDisplay}
            onChange={(e) => setHotlineDisplay(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#212b36]">
            Support Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#212b36]">
            Office Location
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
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
