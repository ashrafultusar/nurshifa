"use client";

import React, { useState } from "react";
import {
  togglePhoneBlacklistAction,
  updateFakeGuardSettingsAction,
} from "@/action/settings.actions";
import type {
  AdminSettingsConfig,
  BlockedOrderAttemptRecord,
} from "@/db/store";
import { formatDashboardDateTime } from "@/lib/date";

interface FakeGuardManagerProps {
  settings: AdminSettingsConfig;
  blockedAttempts: BlockedOrderAttemptRecord[];
  onSettingsUpdated: (updated: AdminSettingsConfig) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function FakeGuardManager({
  settings,
  blockedAttempts,
  onSettingsUpdated,
  onNotify,
}: FakeGuardManagerProps) {
  const [enabled, setEnabled] = useState(settings.fakeOrderGuardEnabled);
  const [oneOrderPerDevice24h, setOneOrderPerDevice24h] = useState(
    settings.oneOrderPerDevice24h
  );
  const [cooldownMinutes, setCooldownMinutes] = useState(
    String(settings.cooldownMinutes)
  );
  const [maxOrdersPer24h, setMaxOrdersPer24h] = useState(
    String(settings.maxOrdersPer24h)
  );
  const [blockRepeatedDigits, setBlockRepeatedDigits] = useState(
    settings.blockRepeatedDigits
  );
  const [newBlockPhone, setNewBlockPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const data = await updateFakeGuardSettingsAction({
        fakeOrderGuardEnabled: enabled,
        oneOrderPerDevice24h,
        cooldownMinutes: Number(cooldownMinutes),
        maxOrdersPer24h: Number(maxOrdersPer24h),
        blockRepeatedDigits,
      });
      if (!data.ok || !data.settings) {
        onNotify(data.error ?? "Failed to update Fake Order Guard", "error");
        return;
      }
      onSettingsUpdated(data.settings);
      onNotify("Auto Fake Order Blocker rules updated!");
    } catch {
      onNotify("Network error while saving Fake Guard rules", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePhoneBlacklist = async (
    phone: string,
    action: "block_phone" | "unblock_phone"
  ) => {
    try {
      const data = await togglePhoneBlacklistAction({ action, phone });
      if (!data.ok || !data.settings) {
        onNotify(data.error ?? "Unable to update phone blacklist", "error");
        return;
      }
      onSettingsUpdated(data.settings);
      if (action === "block_phone") setNewBlockPhone("");
      onNotify(
        action === "block_phone"
          ? `Blocked phone number ${phone}`
          : `Unblocked phone number ${phone}`
      );
    } catch {
      onNotify("Network error while updating blacklist", "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Rules Card */}
      <form
        onSubmit={handleSaveRules}
        className="rounded-xl border border-[#dfe3e8] bg-white p-5"
      >
        <div className="flex flex-col gap-3 border-b border-[#f4f6f8] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[19px] font-bold text-[#212b36]">
                Auto Fake Order Blocker
              </h2>
              <span
                className={`rounded-full px-3 py-0.5 text-[12.5px] font-bold ${
                  enabled
                    ? "bg-[#00ab551f] text-[#007b55]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {enabled ? "Active Protection" : "Paused"}
              </span>
            </div>
            <p className="mt-0.5 text-[13.5px] text-[#637381]">
              Blocks duplicate spam orders, fake BD phone numbers, bot honeypots, gibberish names, and blacklisted numbers.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-10.5 shrink-0 cursor-pointer rounded-lg bg-[#159758] px-5 text-[14.5px] font-bold text-white hover:bg-[#007b55] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Guard Rules"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3.5">
            <div>
              <span className="block text-[14.5px] font-bold text-[#212b36]">
                Enable Guard
              </span>
              <span className="text-[12.5px] text-[#637381]">
                Master anti-spam switch
              </span>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#159758]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#159758]/30 bg-[#f1f9f3] p-3.5">
            <div>
              <span className="block text-[14.5px] font-bold text-[#007b55]">
                1 Order / Device / 24h
              </span>
              <span className="text-[12.5px] text-[#637381]">
                Strict 24h device lock
              </span>
            </div>
            <input
              type="checkbox"
              checked={oneOrderPerDevice24h}
              onChange={(e) => setOneOrderPerDevice24h(e.target.checked)}
              className="h-4 w-4 accent-[#159758]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3.5">
            <div>
              <span className="block text-[14.5px] font-bold text-[#212b36]">
                Block Fake Digits
              </span>
              <span className="text-[12.5px] text-[#637381]">
                01711111111 / 12345678
              </span>
            </div>
            <input
              type="checkbox"
              checked={blockRepeatedDigits}
              onChange={(e) => setBlockRepeatedDigits(e.target.checked)}
              className="h-4 w-4 accent-[#159758]"
            />
          </label>

          <div className="rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3.5">
            <label className="block text-[12px] font-bold text-[#212b36]">
              Duplicate Cooldown (Minutes)
            </label>
            <input
              type="number"
              min={1}
              max={1440}
              required
              value={cooldownMinutes}
              onChange={(e) => setCooldownMinutes(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[13px] font-semibold text-[#159758]"
            />
          </div>

          <div className="rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3.5">
            <label className="block text-[12px] font-bold text-[#212b36]">
              Max Orders / 24 Hours
            </label>
            <input
              type="number"
              min={1}
              max={50}
              required
              value={maxOrdersPer24h}
              onChange={(e) => setMaxOrdersPer24h(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[13px] font-semibold text-[#159758]"
            />
          </div>
        </div>
      </form>

      {/* Blacklist Manager */}
      <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
        <h3 className="text-[15px] font-bold text-[#212b36]">
          Phone Number Blacklist ({settings.blockedPhones.length})
        </h3>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="tel"
            value={newBlockPhone}
            onChange={(e) => setNewBlockPhone(e.target.value)}
            placeholder="Enter BD phone number to block (01xxxxxxxxx)"
            className="h-10 flex-1 rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none sm:max-w-sm"
          />
          <button
            type="button"
            onClick={() => {
              if (newBlockPhone.trim()) {
                void handlePhoneBlacklist(newBlockPhone.trim(), "block_phone");
              }
            }}
            className="h-10 cursor-pointer rounded-lg bg-rose-600 px-4 text-[13px] font-bold text-white hover:bg-rose-700"
          >
            + Block Number
          </button>
        </div>

        {settings.blockedPhones.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {settings.blockedPhones.map((phone) => (
              <span
                key={phone}
                className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[12px] font-semibold text-rose-700"
              >
                <span>{phone}</span>
                <button
                  type="button"
                  onClick={() => void handlePhoneBlacklist(phone, "unblock_phone")}
                  className="cursor-pointer font-bold hover:text-rose-900"
                  aria-label={`Unblock ${phone}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Blocked Attempts Log */}
      <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
        <div className="border-b border-[#dfe3e8] px-5 py-4">
          <h3 className="text-[15px] font-bold text-[#212b36]">
            Blocked Fake / Spam Order Attempts ({blockedAttempts.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#f4f6f8] text-[#637381]">
              <tr>
                <th className="px-5 py-3 font-semibold">Reason</th>
                <th className="px-5 py-3 font-semibold">Phone</th>
                <th className="px-5 py-3 font-semibold">Name / Address</th>
                <th className="px-5 py-3 font-semibold">Detail</th>
                <th className="px-5 py-3 font-semibold text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe3e8]">
              {blockedAttempts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-[#637381]"
                  >
                    No fake or spam order attempts blocked yet.
                  </td>
                </tr>
              ) : (
                blockedAttempts.map((item) => (
                  <tr key={item.id} className="hover:bg-[#f9fafb]">
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                        {item.reason}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#212b36]">
                      {item.phone || "—"}
                    </td>
                    <td className="px-5 py-3 text-[#212b36]">
                      <div className="font-medium">{item.customerName || "—"}</div>
                      <div className="max-w-[200px] truncate text-[11px] text-[#919eab]">
                        {item.address}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[#637381]">{item.detail}</td>
                    <td className="px-5 py-3 text-right text-[#919eab]">
                      {formatDashboardDateTime(item.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
