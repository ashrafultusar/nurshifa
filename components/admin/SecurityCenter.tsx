"use client";

import React, { useState } from "react";
import Link from "next/link";
import { updateUserAccessAction } from "@/action/user.actions";
import type { SafeUser, SecurityAuditLog } from "@/db/store";
import { formatDashboardDateTime } from "@/lib/date";
import type { UserRole } from "@/types/next-auth";

interface SecurityCenterProps {
  users: SafeUser[];
  auditLogs: SecurityAuditLog[];
  currentAdminId: string;
  onUserUpdated: (user: SafeUser) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

const SEVERITY_BADGE: Record<SecurityAuditLog["severity"], string> = {
  info: "bg-[#00ab551f] text-[#007b55] border-[#00ab5529]",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  critical: "bg-rose-50 text-rose-700 border-rose-200",
};

const SECURITY_PILLARS = [
  "NextAuth v5 HttpOnly JWT Sessions (8h TTL)",
  "Next.js 16 proxy.ts Route Guard + Security Headers",
  "Defense-in-Depth RBAC (Proxy + RSC + API)",
  "Bcrypt Salted Password Hashing",
  "Brute-Force Login Rate Limiter (5 attempts / 5m lockout)",
  "Server-Side Order Price Calculation & Audit Logging",
];

export function SecurityCenter({
  users,
  auditLogs,
  currentAdminId,
  onUserUpdated,
  onNotify,
}: SecurityCenterProps) {
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const handleUpdateUser = async (
    userId: string,
    patch: { role?: UserRole; status?: "active" | "suspended" }
  ) => {
    setUpdatingUserId(userId);
    try {
      const data = await updateUserAccessAction(userId, patch);
      if (!data.ok || !data.user) {
        onNotify(data.error ?? "Failed to update user access", "error");
        return;
      }
      onUserUpdated(data.user);
      onNotify(`Updated access for ${data.user.email}`);
    } catch {
      onNotify("Network error while updating user", "error");
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Active Security Posture */}
      <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-[#212b36]">
              Security Architecture Active
            </h2>
            <p className="text-[13.5px] text-[#637381]">
              Multi-layered NextAuth v5 + Next.js 16 protection guarding admin routes and APIs
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00ab551f] px-3.5 py-1 text-[13px] font-bold text-[#007b55]">
            <span className="h-2 w-2 rounded-full bg-[#159758]" />
            Hardened RBAC Enabled
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SECURITY_PILLARS.map((pillar) => (
            <div
              key={pillar}
              className="flex items-center gap-2 rounded-lg border border-[#dfe3e8] bg-[#f9fafb] px-3.5 py-2.5 text-[13.5px] font-medium text-[#212b36]"
            >
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#159758] text-[10px] font-bold text-white">
                ✓
              </span>
              <span>{pillar}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Admin Account (Navigates to Admin-Only /register Page) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dfe3e8] bg-white p-5">
        <div>
          <h2 className="text-[18px] font-bold text-[#212b36]">
            Add New Admin Account
          </h2>
          <p className="text-[13.5px] text-[#637381]">
            Public registration is locked — only existing Admins can open{" "}
            <code className="font-semibold text-[#159758]">/register</code> to create new Admin accounts.
          </p>
        </div>
        <Link
          href="/register"
          className="inline-flex h-10.5 shrink-0 items-center justify-center rounded-lg bg-[#159758] px-4.5 text-[14.5px] font-bold text-white transition-colors hover:bg-[#007b55]"
        >
          + Add Admin Account
        </Link>
      </div>

      {/* User & Role Access Control */}
      <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
        <div className="border-b border-[#dfe3e8] px-5 py-4">
          <h2 className="text-[18px] font-bold text-[#212b36]">
            User Accounts & Role Access Control ({users.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14.5px]">
            <thead className="bg-[#f4f6f8] text-[13px] text-[#637381]">
              <tr>
                <th className="px-5 py-3 font-semibold">Account</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Last Sign-In</th>
                <th className="px-5 py-3 font-semibold text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe3e8]">
              {users.map((user) => {
                const isSelf = user.id === currentAdminId;
                return (
                  <tr key={user.id} className="hover:bg-[#f9fafb]">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#212b36]">
                        {user.name}{" "}
                        {isSelf && (
                          <span className="ml-1 rounded bg-[#00ab551f] px-1.5 py-0.5 text-[10px] font-bold text-[#007b55]">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-[#637381]">
                        {user.email}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          user.role === "admin"
                            ? "bg-[#00ab551f] text-[#007b55]"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          user.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[12px] text-[#637381]">
                      {user.lastLoginAt
                        ? formatDashboardDateTime(user.lastLoginAt)
                        : "Never"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {isSelf ? (
                        <span className="text-[11px] text-[#919eab]">
                          Protected active session
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={updatingUserId === user.id}
                            onClick={() =>
                              handleUpdateUser(user.id, {
                                role: user.role === "admin" ? "user" : "admin",
                              })
                            }
                            className="h-8 cursor-pointer rounded-md border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8] disabled:opacity-50"
                          >
                            {user.role === "admin"
                              ? "Demote to User"
                              : "Promote to Admin"}
                          </button>
                          <button
                            type="button"
                            disabled={updatingUserId === user.id}
                            onClick={() =>
                              handleUpdateUser(user.id, {
                                status:
                                  user.status === "active"
                                    ? "suspended"
                                    : "active",
                              })
                            }
                            className={`h-8 cursor-pointer rounded-md px-2.5 text-[12px] font-semibold disabled:opacity-50 ${
                              user.status === "active"
                                ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                : "bg-[#00ab551f] text-[#007b55] hover:bg-[#00ab5529]"
                            }`}
                          >
                            {user.status === "active" ? "Suspend" : "Activate"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Audit Log */}
      <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
        <div className="border-b border-[#dfe3e8] px-5 py-4">
          <h2 className="text-[16px] font-bold text-[#212b36]">
            Security Audit Log (Latest {auditLogs.length})
          </h2>
        </div>
        <div className="max-h-[380px] overflow-y-auto">
          <table className="w-full text-left text-[12px]">
            <thead className="sticky top-0 bg-[#f4f6f8] text-[#637381]">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Event</th>
                <th className="px-5 py-2.5 font-semibold">Actor</th>
                <th className="px-5 py-2.5 font-semibold">Detail</th>
                <th className="px-5 py-2.5 font-semibold text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe3e8]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#f9fafb]">
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        SEVERITY_BADGE[log.severity]
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-medium text-[#212b36]">
                    {log.actorEmail}
                  </td>
                  <td className="px-5 py-3 text-[#637381]">{log.detail}</td>
                  <td className="px-5 py-3 text-right text-[#919eab]">
                    {formatDashboardDateTime(log.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
