"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import type { DeliveryArea, SingleProduct } from "@/data/product";
import type {
  AdminSettingsConfig,
  BlockedOrderAttemptRecord,
  OrderRecord,
  OrderStatus,
  SafeUser,
  SecurityAuditLog,
} from "@/db/store";
import { DeliveryManager } from "./DeliveryManager";
import { FakeGuardManager } from "./FakeGuardManager";
import { ORDER_STATUS_BADGE, OrdersManager } from "./OrdersManager";
import { ProductEditor } from "./ProductEditor";
import { SecurityCenter } from "./SecurityCenter";
import { SiteProfileManager } from "./SiteProfileManager";
import { TrackingManager } from "./TrackingManager";

export interface AdminSnapshot {
  product: SingleProduct;
  deliveryAreas: DeliveryArea[];
  orders: OrderRecord[];
  users: SafeUser[];
  auditLogs: SecurityAuditLog[];
  settings: AdminSettingsConfig;
  blockedAttempts: BlockedOrderAttemptRecord[];
}

interface AdminWorkspaceProps {
  initialData: AdminSnapshot;
  currentAdmin: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  initialTab?: AdminTab;
}

export type AdminTab =
  | "overview"
  | "orders"
  | "product"
  | "delivery"
  | "tracking"
  | "fakeguard"
  | "site"
  | "security";

export function AdminWorkspace({
  initialData,
  currentAdmin,
  initialTab = "overview",
}: AdminWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<AdminSnapshot>(initialData);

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
  const [prevInitial, setPrevInitial] = useState<AdminSnapshot>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Sync local state cleanly whenever router.refresh() streams fresh MongoDB snapshot from lib/queries.ts
  if (prevInitial !== initialData) {
    setPrevInitial(initialData);
    setData(initialData);
  }

  const notify = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const syncQuietly = () => {
    router.refresh();
  };

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => {
      setRefreshing(false);
      notify("Dashboard synced with MongoDB");
    }, 350);
  };

  const metrics = useMemo(() => {
    const validOrders = data.orders.filter((o) => o.status !== "Cancelled");
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = data.orders.filter((o) => o.status === "Pending");
    const avgOrder =
      validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    const statusCounts: Record<OrderStatus, number> = {
      Pending: 0,
      Confirmed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };
    for (const o of data.orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
    }

    const zoneStats = data.deliveryAreas.map((area) => {
      const list = validOrders.filter((o) => o.deliveryArea === area.label);
      return {
        zone: area.label,
        count: list.length,
        revenue: list.reduce((s, o) => s + o.total, 0),
      };
    });

    return {
      totalOrders: data.orders.length,
      pendingCount: pendingOrders.length,
      totalRevenue,
      avgOrder,
      statusCounts,
      zoneStats,
    };
  }, [data.orders, data.deliveryAreas]);

  const navItems: Array<{ id: AdminTab; label: string; badge?: number }> = [
    { id: "overview", label: "Overview & Analytics" },
    { id: "orders", label: "Orders", badge: metrics.pendingCount },
    { id: "product", label: "Product & SEO" },
    { id: "delivery", label: "Delivery Charges", badge: data.deliveryAreas.length },
    { id: "tracking", label: "Pixel & GTM" },
    {
      id: "fakeguard",
      label: "Fake Order Guard",
      badge: data.blockedAttempts.length,
    },
    { id: "site", label: "Site, Logo & Contact" },
    { id: "security", label: "Users & Security", badge: data.users.length },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6f8] text-[#212b36] lg:flex-row">
      {/* Drawer Backdrop (Mobile & Tablet/MD) */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close admin menu backdrop"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#111c18]/55 backdrop-blur-[2px] transition-opacity lg:hidden"
        />
      )}

      {/* Left Slide-In Hamburger Drawer (< lg) + Persistent Sidebar (>= lg) */}
      <aside
        aria-label="Admin sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col justify-between bg-[#111c18] text-white shadow-2xl transition-transform duration-300 ease-out lg:static lg:inset-y-auto lg:z-auto lg:w-68 lg:max-w-none lg:translate-x-0 lg:pointer-events-auto lg:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
            <div className="flex items-center">
              <span className="text-[17px] font-bold tracking-tight text-white">
                Nur<span className="text-[#22c55e]">shifa</span>
              </span>
              <span className="ml-2 rounded bg-[#159758]/25 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#4ade80] uppercase">
                Admin
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/90 hover:bg-white/10"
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
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors ${
                    active
                      ? "bg-[#159758] text-white shadow-sm"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white/10 text-white/80"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Authenticated Admin Footer */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[13px] font-bold text-white">
                {currentAdmin.name}
              </span>
              <span className="rounded bg-[#159758] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                {currentAdmin.role}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-white/60">
              {currentAdmin.email}
            </p>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="mt-3 h-8 w-full cursor-pointer rounded-lg border border-white/15 bg-white/5 text-[12px] font-semibold text-white transition-colors hover:border-rose-400/40 hover:bg-rose-500/20"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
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
                  <span className="rounded bg-[#111c18] px-2 py-0.5 text-[11px] font-bold text-white lg:hidden">
                    Nur<span className="text-[#4ade80]">shifa</span> Admin
                  </span>
                  <h1 className="text-[18px] font-bold text-[#212b36] sm:text-[20px]">
                    {navItems.find((i) => i.id === activeTab)?.label}
                  </h1>
                </div>
                <p className="text-[12px] text-[#637381]">
                  NextAuth v5 Protected • Single Product Operations Console
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00ab551f] px-3 py-1 text-[11px] font-bold text-[#007b55]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#159758]" />
                Encrypted Session Active
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="h-9 cursor-pointer rounded-lg border border-[#dfe3e8] bg-white px-3.5 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8] disabled:opacity-60"
              >
                {refreshing ? "Syncing..." : "Sync Live Data"}
              </button>
              <Link
                href="/"
                className="inline-flex h-9 items-center rounded-lg border border-[#dfe3e8] bg-[#f4f6f8] px-3 text-[12px] font-semibold text-[#212b36] hover:border-[#159758] hover:text-[#007b55] lg:hidden"
              >
                Storefront ↗
              </Link>
            </div>
          </header>

          {/* Toast */}
          {toast && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-[13px] font-semibold ${
                toast.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-[#159758]/30 bg-[#00ab551f] text-[#007b55]"
              }`}
            >
              {toast.message}
            </div>
          )}

          {/* Tab Views */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
                  <p className="text-[12px] font-medium text-[#637381]">
                    Net Revenue
                  </p>
                  <p className="mt-1.5 text-[26px] font-bold text-[#159758]">
                    ৳{metrics.totalRevenue.toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-[#919eab]">
                    Excluding cancelled orders
                  </p>
                </div>

                <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
                  <p className="text-[12px] font-medium text-[#637381]">
                    Total Orders
                  </p>
                  <p className="mt-1.5 text-[26px] font-bold text-[#212b36]">
                    {metrics.totalOrders}
                  </p>
                  <p className="mt-1 text-[11px] text-[#919eab]">
                    Single-product checkout funnel
                  </p>
                </div>

                <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
                  <p className="text-[12px] font-medium text-[#637381]">
                    Pending Confirmation
                  </p>
                  <p className="mt-1.5 text-[26px] font-bold text-amber-600">
                    {metrics.pendingCount}
                  </p>
                  <p className="mt-1 text-[11px] text-[#919eab]">
                    Requires telesales call
                  </p>
                </div>

                <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
                  <p className="text-[12px] font-medium text-[#637381]">
                    Avg. Order Value
                  </p>
                  <p className="mt-1.5 text-[26px] font-bold text-[#212b36]">
                    ৳{metrics.avgOrder.toLocaleString("en-US")}
                  </p>
                  <p className="mt-1 text-[11px] text-[#919eab]">
                    Across 450gm & 900gm packs
                  </p>
                </div>
              </div>

              {/* Analytics Row */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
                  <h2 className="text-[15px] font-bold text-[#212b36]">
                    Order Fulfillment Pipeline
                  </h2>
                  <div className="mt-4 space-y-3">
                    {(
                      Object.keys(metrics.statusCounts) as OrderStatus[]
                    ).map((st) => {
                      const count = metrics.statusCounts[st];
                      const pct =
                        metrics.totalOrders > 0
                          ? Math.round((count / metrics.totalOrders) * 100)
                          : 0;
                      return (
                        <div key={st}>
                          <div className="flex justify-between text-[12px] font-medium">
                            <span className="text-[#212b36]">{st}</span>
                            <span className="text-[#637381]">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#f4f6f8]">
                            <div
                              className="h-full rounded-full bg-[#159758] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
                  <h2 className="text-[15px] font-bold text-[#212b36]">
                    Delivery Zone Performance
                  </h2>
                  <div className="mt-4 space-y-3">
                    {metrics.zoneStats.map((z) => (
                      <div
                        key={z.zone}
                        className="flex items-center justify-between rounded-xl border border-[#dfe3e8] bg-[#f9fafb] px-4 py-3"
                      >
                        <div>
                          <p className="text-[13px] font-bold text-[#212b36]">
                            {z.zone}
                          </p>
                          <p className="text-[11px] text-[#637381]">
                            {z.count} orders
                          </p>
                        </div>
                        <span className="text-[15px] font-bold text-[#159758]">
                          ৳{z.revenue.toLocaleString("en-US")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick Recent Orders */}
              <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
                <div className="flex items-center justify-between border-b border-[#dfe3e8] px-5 py-4">
                  <h2 className="text-[15px] font-bold text-[#212b36]">
                    Latest Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="cursor-pointer text-[12px] font-semibold text-[#159758] hover:underline"
                  >
                    Manage All Orders →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-[#f4f6f8] text-[#637381]">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Order ID</th>
                        <th className="px-5 py-3 font-semibold">Customer</th>
                        <th className="px-5 py-3 font-semibold">Variant</th>
                        <th className="px-5 py-3 font-semibold">Total</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfe3e8]">
                      {data.orders.slice(0, 5).map((order) => (
                        <tr key={order.id} className="hover:bg-[#f9fafb]">
                          <td className="px-5 py-3 font-bold text-[#212b36]">
                            {order.id}
                          </td>
                          <td className="px-5 py-3">
                            <div className="font-medium text-[#212b36]">
                              {order.customerName}
                            </div>
                            <div className="text-[11px] text-[#637381]">
                              {order.phone}
                            </div>
                          </td>
                          <td className="px-5 py-3 text-[#212b36]">
                            {order.variant} × {order.quantity}
                          </td>
                          <td className="px-5 py-3 font-bold text-[#159758]">
                            ৳{order.total.toLocaleString("en-US")}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                ORDER_STATUS_BADGE[order.status]
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "orders" && (
            <OrdersManager
              orders={data.orders}
              onOrderUpdated={(updated) => {
                setData((prev) => ({
                  ...prev,
                  orders: prev.orders.map((o) =>
                    o.id === updated.id ? updated : o
                  ),
                }));
                void syncQuietly();
              }}
              onOrderDeleted={(deletedId) => {
                setData((prev) => ({
                  ...prev,
                  orders: prev.orders.filter((o) => o.id !== deletedId),
                }));
                void syncQuietly();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "product" && (
            <ProductEditor
              product={data.product}
              onProductUpdated={(updated) => {
                setData((prev) => ({ ...prev, product: updated }));
                void syncQuietly();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "delivery" && (
            <DeliveryManager
              deliveryAreas={data.deliveryAreas}
              onAreasChanged={(areas) => {
                setData((prev) => ({ ...prev, deliveryAreas: areas }));
                void syncQuietly();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "tracking" && (
            <TrackingManager
              settings={data.settings}
              onSettingsUpdated={(updated) => {
                setData((prev) => ({ ...prev, settings: updated }));
                void syncQuietly();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "fakeguard" && (
            <FakeGuardManager
              settings={data.settings}
              blockedAttempts={data.blockedAttempts}
              onSettingsUpdated={(updated) => {
                setData((prev) => ({ ...prev, settings: updated }));
                syncQuietly();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "site" && (
            <SiteProfileManager
              settings={data.settings}
              onSettingsUpdated={(updated) => {
                setData((prev) => ({ ...prev, settings: updated }));
                syncQuietly();
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "security" && (
            <SecurityCenter
              users={data.users}
              auditLogs={data.auditLogs}
              currentAdminId={currentAdmin.id}
              onUserUpdated={(updated) => {
                setData((prev) => ({
                  ...prev,
                  users: prev.users.map((u) =>
                    u.id === updated.id ? updated : u
                  ),
                }));
                void syncQuietly();
              }}
              onNotify={notify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
