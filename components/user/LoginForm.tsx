"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { BrandLogo, MailOutlineIcon } from "./Icons";

interface LoginFormProps {
  currentUserEmail?: string | null;
  currentUserRole?: string | null;
}

export function LoginForm({
  currentUserEmail,
  currentUserRole,
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/my-nursshifa-dashboard";
  const urlError = searchParams.get("error");
  const registered = searchParams.get("registered");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (urlError === "AccessDenied") {
      return "Admin privileges required. Your signed-in account does not have Admin access.";
    }
    if (urlError === "CredentialsSignin") {
      return "Invalid email or password.";
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (result?.error) {
        if (result.code === "rate_limited") {
          setError(
            "Too many failed attempts. Please wait 5 minutes before trying again."
          );
        } else if (result.code === "account_suspended") {
          setError(
            "This account has been suspended. Contact a Super Admin for assistance."
          );
        } else {
          setError("Invalid email or password.");
        }
        return;
      }

      // Inspect session role to send admins to dashboard and standard users to storefront
      const sessionRes = await fetch("/api/auth/session");
      const sessionData = (await sessionRes.json()) as {
        user?: { role?: string };
      } | null;

      if (sessionData?.user?.role === "admin") {
        const target = callbackUrl.startsWith("/my-nursshifa-dashboard")
          ? callbackUrl
          : "/my-nursshifa-dashboard";
        router.push(target);
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-[#dfe3e8] bg-white p-6 shadow-lp-card sm:p-8">
      <div className="flex flex-col items-center text-center">
        <Link href="/" aria-label="Nurshifa Storefront">
          <BrandLogo size="md" />
        </Link>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#00ab551f] px-3 py-1 text-[11px] font-bold tracking-wide text-[#007b55] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#159758]" />
          NextAuth Protected Portal
        </div>
        <h1 className="ff-georgia mt-3 text-[24px] font-bold text-[#212b36]">
          Sign in to your account
        </h1>
        <p className="mt-1 text-[13px] text-[#637381]">
          Secure access for Nurshifa Admin & Customers
        </p>
      </div>

      {registered && (
        <div className="mt-5 rounded-xl border border-[#159758]/30 bg-[#00ab551f] px-3.5 py-2.5 text-[13px] font-medium text-[#007b55]">
          Registration successful! Sign in with your credentials below.
        </div>
      )}

      {currentUserEmail && currentUserRole !== "admin" && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[12px] text-amber-900">
          <p className="font-semibold">
            Signed in as {currentUserEmail} ({currentUserRole})
          </p>
          <p className="mt-0.5 text-amber-800">
            This account does not have Admin dashboard access.
          </p>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="mt-2 cursor-pointer font-bold text-[#159758] underline"
          >
            Sign out to switch account
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#ff4842]/30 bg-[#ff4842]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#b71d18]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-[13px] font-semibold text-[#212b36]"
          >
            Email Address
          </label>
          <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-lg border border-[#dfe3e8] bg-white px-3.5 focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
            <MailOutlineIcon className="h-4 w-4 shrink-0 text-[#919eab]" />
            <input
              id="login-email"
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
            htmlFor="login-password"
            className="block text-[13px] font-semibold text-[#212b36]"
          >
            Password
          </label>
          <div className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-[#dfe3e8] bg-white px-3.5 focus-within:border-[#159758] focus-within:ring-4 focus-within:ring-[#159758]/12">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-full w-full bg-transparent text-[14px] text-[#212b36] placeholder:text-[#919eab] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="cursor-pointer text-[12px] font-semibold text-[#637381] hover:text-[#212b36]"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="shadow-lp-button mt-2 h-11 w-full cursor-pointer rounded-full bg-[#159758] text-[15px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? "Verifying credentials..." : "Sign In"}
        </button>
      </form>

      {/* Quick Demo Credentials */}
      <div className="mt-5 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3.5 text-[12px] text-[#637381]">
        <p className="font-semibold text-[#212b36]">Demo Accounts (Local)</p>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <span>
            Admin: <code className="text-[#212b36]">admin@nurshifa.com</code> /{" "}
            <code className="text-[#212b36]">Admin@1234</code>
          </span>
          <button
            type="button"
            onClick={() => {
              setEmail("admin@nurshifa.com");
              setPassword("Admin@1234");
            }}
            className="cursor-pointer font-semibold text-[#159758] hover:underline"
          >
            Fill Admin
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#f4f6f8] pt-4 text-[13px]">
        <Link href="/" className="font-medium text-[#637381] hover:text-[#212b36]">
          ← Back to Store
        </Link>
        <Link
          href="/register"
          className="font-semibold text-[#159758] hover:underline"
        >
          Create account →
        </Link>
      </div>
    </div>
  );
}
