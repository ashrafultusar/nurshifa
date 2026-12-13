"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import type { AdminNavCounts } from "@/db/store";

interface AdminShellContextValue {
  notify: (message: string, type?: "success" | "error") => void;
  syncQuietly: () => void;
  syncKey: number;
}

const AdminShellContext = createContext<AdminShellContextValue | null>(null);

export function useAdminShell(): AdminShellContextValue {
  const ctx = useContext(AdminShellContext);
  if (!ctx) {
    throw new Error("useAdminShell must be used inside AdminShell");
  }
  return ctx;
}

interface AdminShellProps {
  currentAdmin: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  counts: AdminNavCounts;
  children: React.ReactNode;
}

interface NavRouteItem {
  href: string;
  label: string;
  subtitle: string;
  badge?: number;
  exact?: boolean;
}

export function AdminShell({
  currentAdmin,
  counts,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [syncKey, setSyncKey] = useState(0);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);

  const notify = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  const syncQuietly = () => {
    router.refresh();
  };

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => {
      setSyncKey((k) => k + 1);
      setRefreshing(false);
      notify("Dashboard synced with MongoDB");
    }, 350);
  };

  const navItems: NavRouteItem[] = [
    {
      href: "/my-nursshifa-dashboard",
      label: "Overview & Analytics",
      subtitle: "NextAuth v5 Protected • Single Product Operations Console",
      exact: true,
    },
    {
      href: "/my-nursshifa-dashboard/orders",
      label: "Orders",
      subtitle: "Manage customer COD orders, call numbers, and order statuses",
      badge: counts.pendingOrders,
    },
    {
      href: "/my-nursshifa-dashboard/product",
      label: "Product & SEO",
      subtitle: "Edit product gallery, rich description, tabs, variants & SEO",
    },
    {
      href: "/my-nursshifa-dashboard/delivery",
      label: "Delivery Charges",
      subtitle: "Configure delivery zones, charges & estimated delivery days",
      badge: counts.deliveryAreas,
    },
    {
      href: "/my-nursshifa-dashboard/tracking",
      label: "Pixel & GTM",
      subtitle: "Meta Pixel, Conversions API & Google Tag Manager settings",
    },
    {
      href: "/my-nursshifa-dashboard/fake-guard",
      label: "Fake Order Guard",
      subtitle: "Device cooldowns, phone blacklists & blocked attempt logs",
      badge: counts.blockedAttempts,
    },
    {
      href: "/my-nursshifa-dashboard/site",
      label: "Site, Logo & Contact",
      subtitle: "Brand logo, hotline, WhatsApp, storefront copy & footer links",
    },
    {
      href: "/my-nursshifa-dashboard/security",
      label: "Users & Security",
      subtitle: "Admin access control, user status & security audit trail",
      badge: counts.users,
    },
  ];

  const isRouteActive = (item: NavRouteItem) => {
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const activeItem =
    navItems.find((item) => isRouteActive(item)) ?? navItems[0];

  return (
    <AdminShellContext.Provider value={{ notify, syncQuietly, syncKey }}>
      <div className="flex min-h-screen flex-col bg-[#f4f6f8] text-[#212b36] lg:h-dvh lg:flex-row lg:overflow-hidden">
        {/* Drawer Backdrop (Mobile & Tablet/MD) */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close admin menu backdrop"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#111c18]/55 backdrop-blur-[2px] transition-opacity lg:hidden"
          />
        )}

        {/* Left Slide-In Hamburger Drawer (< lg) + Fixed Sidebar (>= lg) */}
        <aside
          aria-label="Admin sidebar navigation"
          className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col justify-between bg-[#111c18] text-white shadow-2xl transition-transform duration-300 ease-out lg:static lg:inset-y-auto lg:z-auto lg:h-full lg:w-68 lg:max-w-none lg:translate-x-0 lg:pointer-events-auto lg:shadow-none ${
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full pointer-events-none"
          }`}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
              <Link
                href="/my-nursshifa-dashboard"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center"
              >
                <span className="text-[19px] font-bold tracking-tight text-white">
                  Nur<span className="text-[#22c55e]">shifa</span>
                </span>
                <span className="ml-2 rounded bg-[#159758]/25 px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#4ade80] uppercase">
                  Admin
                </span>
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  className="rounded-md border border-white/15 px-2.5 py-1 text-[12px] font-semibold text-white/90 hover:bg-white/10"
                >
                  Storefront ↗
                </Link>
                <button
                  type="button"
                  aria-label="Close admin menu"
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <nav
              aria-label="Admin navigation"
              className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-4"
            >
              {navItems.map((item) => {
                const active = isRouteActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-left text-[15px] font-semibold transition-colors ${
                      active
                        ? "bg-[#159758] text-white shadow-sm"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.badge === "number" && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-white/80"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Authenticated Admin Footer */}
          <div className="shrink-0 border-t border-white/10 p-4">
            <div className="rounded-xl bg-white/5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[15px] font-bold text-white">
                  {currentAdmin.name}
                </span>
                <span className="rounded bg-[#159758] px-2 py-0.5 text-[11px] font-bold uppercase">
                  {currentAdmin.role}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[13px] text-white/60">
                {currentAdmin.email}
              </p>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="mt-3 h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/5 text-[13.5px] font-semibold text-white transition-colors hover:border-rose-400/40 hover:bg-rose-500/20"
              >
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Scrollable Main Content */}
        <div className="min-w-0 flex-1 p-4 sm:p-6 lg:h-full lg:overflow-y-auto lg:p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Top Bar */}
            <header className="sticky top-3 z-30 flex flex-col gap-3 rounded-xl border border-[#dfe3e8] bg-white/95 px-4 py-3.5 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:static lg:z-auto lg:bg-white lg:py-4 lg:shadow-none">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Open admin menu"
                  aria-expanded={sidebarOpen}
                  onClick={() => setSidebarOpen(true)}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#dfe3e8] bg-[#f4f6f8] text-[#212b36] transition-colors hover:border-[#159758] hover:bg-[#00ab551f] hover:text-[#007b55] lg:hidden"
                >
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </svg>
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#111c18] px-2 py-0.5 text-[12px] font-bold text-white lg:hidden">
                      Nur<span className="text-[#4ade80]">shifa</span> Admin
                    </span>
                    <h1 className="text-[20px] font-bold text-[#212b36] sm:text-[22px] lg:text-[24px]">
                      {activeItem.label}
                    </h1>
                  </div>
                  <p className="text-[13px] text-[#637381] lg:text-[14px]">
                    {activeItem.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00ab551f] px-3 py-1 text-[12px] font-bold text-[#007b55]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#159758]" />
                  Encrypted Session Active
                </span>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="h-10 cursor-pointer rounded-lg border border-[#dfe3e8] bg-white px-4 text-[13.5px] font-semibold text-[#212b36] hover:bg-[#f4f6f8] disabled:opacity-60"
                >
                  {refreshing ? "Syncing..." : "Sync Live Data"}
                </button>
                <Link
                  href="/"
                  className="inline-flex h-10 items-center rounded-lg border border-[#dfe3e8] bg-[#f4f6f8] px-3.5 text-[13.5px] font-semibold text-[#212b36] hover:border-[#159758] hover:text-[#007b55] lg:hidden"
                >
                  Storefront ↗
                </Link>
              </div>
            </header>

            {/* Toast */}
            {toast && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-[14.5px] font-semibold ${
                  toast.type === "error"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-[#159758]/30 bg-[#00ab551f] text-[#007b55]"
                }`}
              >
                {toast.message}
              </div>
            )}

            {/* Route Page Content */}
            {children}
          </div>
        </div>
      </div>
    </AdminShellContext.Provider>
  );
}
