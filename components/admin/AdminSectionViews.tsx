"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { DeliveryArea, SingleProduct } from "@/data/product";
import type {
  AdminSettingsConfig,
  BlockedOrderAttemptRecord,
  OrderRecord,
  OrderStatus,
  SafeUser,
  SecurityAuditLog,
} from "@/db/store";
import { PhoneOutlineIcon } from "@/components/user/Icons";
import { formatDashboardDateTime } from "@/lib/date";
import { buildTelHref } from "@/lib/validation";
import { useAdminShell } from "./AdminShell";
import { DeliveryManager } from "./DeliveryManager";
import { FakeGuardManager } from "./FakeGuardManager";
import { ORDER_STATUS_BADGE, OrdersManager } from "./OrdersManager";
import { OverviewCharts } from "./OverviewCharts";
import { ProductEditor } from "./ProductEditor";
import { SecurityCenter } from "./SecurityCenter";
import { SiteProfileManager } from "./SiteProfileManager";
import { TrackingManager } from "./TrackingManager";

function useSyncedState<T>(initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(initialValue);
  const [prevInitial, setPrevInitial] = useState<T>(initialValue);
  if (prevInitial !== initialValue) {
    setPrevInitial(initialValue);
    setState(initialValue);
  }
  return [state, setState];
}

export function OverviewRouteView({
  orders,
  blockedAttempts,
  deliveryAreas,
  product,
}: {
  orders: OrderRecord[];
  blockedAttempts: BlockedOrderAttemptRecord[];
  deliveryAreas: DeliveryArea[];
  product: SingleProduct;
}) {
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== "Cancelled");
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === "Pending");
    const avgOrder =
      validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    const statusCounts: Record<OrderStatus, number> = {
      Pending: 0,
      Confirmed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
    }

    const zoneStats = deliveryAreas.map((area) => {
      const list = validOrders.filter((o) => o.deliveryArea === area.label);
      return {
        zone: area.label,
        count: list.length,
        revenue: list.reduce((s, o) => s + o.total, 0),
      };
    });

    return {
      totalOrders: orders.length,
      pendingCount: pendingOrders.length,
      totalRevenue,
      avgOrder,
      statusCounts,
      zoneStats,
    };
  }, [orders, deliveryAreas]);

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <p className="text-[14px] font-medium text-[#637381]">Net Revenue</p>
          <p className="mt-1.5 text-[28px] font-bold text-[#159758] lg:text-[32px]">
            ৳{metrics.totalRevenue.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-[12.5px] text-[#919eab]">
            Excluding cancelled orders
          </p>
        </div>

        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <p className="text-[14px] font-medium text-[#637381]">
            Total Orders
          </p>
          <p className="mt-1.5 text-[28px] font-bold text-[#212b36] lg:text-[32px]">
            {metrics.totalOrders}
          </p>
          <p className="mt-1 text-[12.5px] text-[#919eab]">
            Single-product checkout funnel
          </p>
        </div>

        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <p className="text-[14px] font-medium text-[#637381]">
            Pending Confirmation
          </p>
          <p className="mt-1.5 text-[28px] font-bold text-amber-600 lg:text-[32px]">
            {metrics.pendingCount}
          </p>
          <p className="mt-1 text-[12.5px] text-[#919eab]">
            Requires telesales call
          </p>
        </div>

        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <p className="text-[14px] font-medium text-[#637381]">
            Avg. Order Value
          </p>
          <p className="mt-1.5 text-[28px] font-bold text-[#212b36] lg:text-[32px]">
            ৳{metrics.avgOrder.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-[12.5px] text-[#919eab]">
            Across {product.variants.map((v) => v.label).join(" & ") || "all"}{" "}
            packs
          </p>
        </div>
      </div>

      {/* Interactive Overview Graphs */}
      <OverviewCharts
        orders={orders}
        blockedAttempts={blockedAttempts}
        statusCounts={metrics.statusCounts}
        zoneStats={metrics.zoneStats}
      />

      {/* Quick Recent Orders */}
      <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
        <div className="flex items-center justify-between border-b border-[#dfe3e8] px-5 py-4">
          <h2 className="text-[17px] font-bold text-[#212b36]">
            Latest Orders
          </h2>
          <Link
            href="/my-nursshifa-dashboard/orders"
            className="text-[14px] font-semibold text-[#159758] hover:underline"
          >
            Manage All Orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14.5px]">
            <thead className="bg-[#f4f6f8] text-[13px] text-[#637381]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Order ID</th>
                <th className="px-5 py-3.5 font-semibold">Customer</th>
                <th className="px-5 py-3.5 font-semibold">Variant</th>
                <th className="px-5 py-3.5 font-semibold">Total</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe3e8]">
              {orders.slice(0, 5).map((order) => (
                <tr key={order.id} className="hover:bg-[#f9fafb]">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-[#212b36]">{order.id}</div>
                    <div className="text-[12px] text-[#919eab]">
                      {formatDashboardDateTime(order.createdAt)}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#212b36]">
                      {order.customerName}
                    </div>
                    <a
                      href={buildTelHref(order.phone)}
                      onClick={(e) => e.stopPropagation()}
                      title={`Call ${order.phone}`}
                      className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-medium text-[#159758] hover:text-[#007b55] hover:underline"
                    >
                      <PhoneOutlineIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>{order.phone}</span>
                    </a>
                  </td>
                  <td className="px-5 py-3.5 text-[#212b36]">
                    {order.variant} × {order.quantity}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-[#159758]">
                    ৳{order.total.toLocaleString("en-US")}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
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
  );
}

export function OrdersRouteView({
  initialOrders,
}: {
  initialOrders: OrderRecord[];
}) {
  const { notify, syncQuietly } = useAdminShell();
  const [orders, setOrders] = useSyncedState(initialOrders);

  return (
    <OrdersManager
      orders={orders}
      onOrderUpdated={(updated) => {
        setOrders((prev) =>
          prev.map((o) => (o.id === updated.id ? updated : o))
        );
        syncQuietly();
      }}
      onOrderDeleted={(deletedId) => {
        setOrders((prev) => prev.filter((o) => o.id !== deletedId));
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}

export function ProductRouteView({
  initialProduct,
}: {
  initialProduct: SingleProduct;
}) {
  const { notify, syncQuietly, syncKey } = useAdminShell();
  const [product, setProduct] = useSyncedState(initialProduct);

  return (
    <ProductEditor
      key={syncKey}
      product={product}
      onProductUpdated={(updated) => {
        setProduct(updated);
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}

export function DeliveryRouteView({
  initialAreas,
}: {
  initialAreas: DeliveryArea[];
}) {
  const { notify, syncQuietly } = useAdminShell();
  const [areas, setAreas] = useSyncedState(initialAreas);

  return (
    <DeliveryManager
      deliveryAreas={areas}
      onAreasChanged={(nextAreas) => {
        setAreas(nextAreas);
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}

export function TrackingRouteView({
  initialSettings,
}: {
  initialSettings: AdminSettingsConfig;
}) {
  const { notify, syncQuietly, syncKey } = useAdminShell();
  const [settings, setSettings] = useSyncedState(initialSettings);

  return (
    <TrackingManager
      key={syncKey}
      settings={settings}
      onSettingsUpdated={(updated) => {
        setSettings(updated);
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}

export function FakeGuardRouteView({
  initialSettings,
  initialBlockedAttempts,
}: {
  initialSettings: AdminSettingsConfig;
  initialBlockedAttempts: BlockedOrderAttemptRecord[];
}) {
  const { notify, syncQuietly, syncKey } = useAdminShell();
  const [settings, setSettings] = useSyncedState(initialSettings);

  return (
    <FakeGuardManager
      key={syncKey}
      settings={settings}
      blockedAttempts={initialBlockedAttempts}
      onSettingsUpdated={(updated) => {
        setSettings(updated);
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}

export function SiteRouteView({
  initialSettings,
}: {
  initialSettings: AdminSettingsConfig;
}) {
  const { notify, syncQuietly, syncKey } = useAdminShell();
  const [settings, setSettings] = useSyncedState(initialSettings);

  return (
    <SiteProfileManager
      key={syncKey}
      settings={settings}
      onSettingsUpdated={(updated) => {
        setSettings(updated);
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}

export function SecurityRouteView({
  initialUsers,
  initialAuditLogs,
  currentAdminId,
}: {
  initialUsers: SafeUser[];
  initialAuditLogs: SecurityAuditLog[];
  currentAdminId: string;
}) {
  const { notify, syncQuietly } = useAdminShell();
  const [users, setUsers] = useSyncedState(initialUsers);

  return (
    <SecurityCenter
      users={users}
      auditLogs={initialAuditLogs}
      currentAdminId={currentAdminId}
      onUserUpdated={(updated) => {
        setUsers((prev) =>
          prev.map((u) => (u.id === updated.id ? updated : u))
        );
        syncQuietly();
      }}
      onNotify={notify}
    />
  );
}
