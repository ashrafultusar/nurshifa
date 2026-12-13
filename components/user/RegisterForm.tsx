"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerUserAction } from "@/action/auth.actions";
import type { UserRole } from "@/types/next-auth";
import { BrandLogo, MailOutlineIcon, UserInputIcon } from "./Icons";

interface RegisterFormProps {
  brandName?: string;
  logoUrl?: string;
  createdByEmail?: string | null;
}

export function RegisterForm({
  brandName = "Nurshifa",
  logoUrl = "",
  createdByEmail,
}: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("admin");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setSuccessMsg(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await registerUserAction({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      if (!data.ok || !data.user) {
        setError(data.error ?? "Account creation failed.");
        return;
      }

      setSuccessMsg(
        `${data.user.role.toUpperCase()} account created for ${data.user.email}! Returning to dashboard...`
      );
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        router.push("/my-nursshifa-dashboard?tab=security");
        router.refresh();
      }, 900);
    } catch {
      setError("Unable to create account. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[460px] rounded-2xl border border-[#dfe3e8] bg-white p-6 shadow-lp-card sm:p-8">
      <div className="flex flex-col items-center text-center">
        <Link href="/my-nursshifa-dashboard?tab=security" aria-label={brandName}>
          <BrandLogo size="md" brandName={brandName} logoUrl={logoUrl} />
        </Link>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#00ab551f] px-3 py-1 text-[11px] font-bold tracking-wide text-[#007b55] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#159758]" />
          Admin-Only Account Registration
        </div>
        <h1 className="ff-georgia mt-3 text-[24px] font-bold text-[#212b36]">
          Add New Admin Account
        </h1>
        <p className="mt-1 text-[13px] text-[#637381]">
          {createdByEmail
            ? `Signed in as ${createdByEmail} • Create a new Admin or Staff account`
            : "Create a new Admin or Staff account"}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#ff4842]/30 bg-[#ff4842]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#b71d18]"
        >
          {error}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-[#159758]/30 bg-[#00ab551f] px-3.5 py-2.5 text-[13px] font-semibold text-[#007b55]"
        >
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="reg-name"
            className="block text-[13px] font-semibold text-[#212b36]"
          >
            Full Name
          </label>
          <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-lg border border-[#dfe3e8] bg-white px-3.5 focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
            <UserInputIcon className="h-4 w-4 shrink-0 text-[#919eab]" />
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tariq Hasan"
              className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-[#919eab] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-[13px] font-semibold text-[#212b36]"
          >
            Email Address
          </label>
          <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-lg border border-[#dfe3e8] bg-white px-3.5 focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
            <MailOutlineIcon className="h-4 w-4 shrink-0 text-[#919eab]" />
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@nurshifa.com"
              className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-[#919eab] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-role"
            className="block text-[13px] font-semibold text-[#212b36]"
          >
            Account Role
          </label>
          <select
            id="reg-role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="mt-1.5 h-11 w-full rounded-lg border border-[#dfe3e8] bg-white px-3.5 text-[14px] font-semibold text-[#212b36] focus:border-[#159758] focus:ring-4 focus:ring-[#159758]/12 focus:outline-none"
          >
            <option value="admin">Admin (Full Dashboard Access)</option>
            <option value="user">User (Standard Account)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-password"
              className="block text-[13px] font-semibold text-[#212b36]"
            >
              Password
            </label>
            <div className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-[#dfe3e8] bg-white px-3 focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars"
                className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-[#919eab] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-confirm"
              className="block text-[13px] font-semibold text-[#212b36]"
            >
              Confirm Password
            </label>
            <div className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-[#dfe3e8] bg-white px-3 focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-[#919eab] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <div className="flex flex-wrap gap-2">
            <span className={checks.length ? "font-semibold text-[#159758]" : "text-[#919eab]"}>
              • 8+ chars
            </span>
            <span className={checks.upper ? "font-semibold text-[#159758]" : "text-[#919eab]"}>
              • Uppercase
            </span>
            <span className={checks.lower ? "font-semibold text-[#159758]" : "text-[#919eab]"}>
              • Lowercase
            </span>
            <span className={checks.number ? "font-semibold text-[#159758]" : "text-[#919eab]"}>
              • Number
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="cursor-pointer font-semibold text-[#637381] hover:text-[#212b36]"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="shadow-lp-button h-11 w-full cursor-pointer rounded-full bg-[#159758] text-[15px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? "Creating account..." : "+ Create Admin Account"}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between border-t border-[#f4f6f8] pt-4 text-[13px]">
        <Link
          href="/my-nursshifa-dashboard?tab=security"
          className="font-semibold text-[#159758] hover:underline"
        >
          ← Back to Admin Dashboard
        </Link>
        <Link href="/" className="font-medium text-[#637381] hover:text-[#212b36]">
          Storefront ↗
        </Link>
      </div>
    </div>
  );
}
