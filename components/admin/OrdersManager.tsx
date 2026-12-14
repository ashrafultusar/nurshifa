"use client";

import React, { useMemo, useState } from "react";
import {
  deleteOrderAction,
  updateOrderStatusAction,
} from "@/action/order.actions";
import type { OrderRecord, OrderStatus } from "@/db/store";
import { PhoneOutlineIcon } from "@/components/user/Icons";
import { formatDashboardDateTime, getStoreDayKey } from "@/lib/date";
import { buildTelHref } from "@/lib/validation";

interface OrdersManagerProps {
  orders: OrderRecord[];
  onOrderUpdated: (updated: OrderRecord) => void;
  onOrderDeleted: (orderId: string) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

const ALL_STATUSES: Array<"All" | OrderStatus> = [
  "All",
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const STATUS_OPTIONS: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-[#00ab551f] text-[#007b55] border-[#00ab5529]",
  Shipped: "bg-sky-50 text-sky-700 border-sky-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

export function OrdersManager({
  orders,
  onOrderUpdated,
  onOrderDeleted,
  onNotify,
}: OrdersManagerProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "All" && order.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const data = await updateOrderStatusAction(orderId, status);
      if (!data.ok || !data.order) {
        onNotify(data.error ?? "Failed to update order status", "error");
        return;
      }
      onOrderUpdated(data.order);
      if (selectedOrder?.id === data.order.id) {
        setSelectedOrder(data.order);
      }
      onNotify(`Order ${orderId} updated to ${status}`);
    } catch {
      onNotify("Network error while updating order", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setUpdatingId(orderId);
    try {
      const data = await deleteOrderAction(orderId);
      if (!data.ok) {
        onNotify(data.error ?? "Failed to delete order", "error");
        return;
      }
      onOrderDeleted(orderId);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(null);
      }
      onNotify(`Deleted order ${orderId}`);
    } catch {
      onNotify("Network error while deleting order", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Order ID",
      "Customer",
      "Phone",
      "Address",
      "Variant",
      "Quantity",
      "Delivery Area",
      "Total",
      "Status",
      "Created At",
    ];
    const rows = filteredOrders.map((o) => [
      o.id,
      o.customerName,
      o.phone,
      o.address,
      o.variant,
      String(o.quantity),
      o.deliveryArea,
      String(o.total),
      o.status,
      formatDashboardDateTime(o.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nurshifa-orders-${getStoreDayKey(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${filteredOrders.length} orders to CSV`);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#dfe3e8] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, phone, or address..."
            className="h-10.5 w-full rounded-lg border border-[#dfe3e8] bg-[#f9fafb] px-3.5 text-[14.5px] text-[#212b36] placeholder:text-[#919eab] focus:border-[#159758] focus:bg-white focus:outline-none sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {ALL_STATUSES.map((st) => {
              const active = st === statusFilter;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-colors ${
                    active
                      ? "bg-[#159758] text-white"
                      : "bg-[#f4f6f8] text-[#637381] hover:bg-[#e9edf0] hover:text-[#212b36]"
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-10.5 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#dfe3e8] bg-white px-4 text-[14px] font-semibold text-[#212b36] transition-colors hover:bg-[#f4f6f8]"
        >
          Export CSV ({filteredOrders.length})
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14.5px]">
            <thead className="bg-[#f4f6f8] text-[13px] text-[#637381]">
              <tr>
                <th className="px-4 py-3.5 font-semibold">Order</th>
                <th className="px-4 py-3.5 font-semibold">Customer</th>
                <th className="px-4 py-3.5 font-semibold">Item</th>
                <th className="px-4 py-3.5 font-semibold">Delivery</th>
                <th className="px-4 py-3.5 font-semibold">Total</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-4 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe3e8]">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-[14.5px] text-[#637381]"
                  >
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#f9fafb]">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-[#212b36]">{order.id}</div>
                      <div className="text-[12.5px] text-[#919eab]">
                        {formatDashboardDateTime(order.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-[#212b36]">
                        {order.customerName}
                      </div>
                      <a
                        href={buildTelHref(order.phone)}
                        onClick={(e) => e.stopPropagation()}
                        title={`Call ${order.phone}`}
                        className="mt-0.5 inline-flex items-center gap-1 text-[13.5px] font-medium text-[#159758] hover:text-[#007b55] hover:underline"
                      >
                        <PhoneOutlineIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{order.phone}</span>
                      </a>
                      <div className="mt-0.5 max-w-[220px] truncate text-[12.5px] text-[#919eab]">
                        {order.address}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top font-medium text-[#212b36]">
                      {order.variant} × {order.quantity}
                    </td>
                    <td className="px-4 py-3.5 align-top text-[#637381]">
                      {order.deliveryArea}
                    </td>
                    <td className="px-4 py-3.5 align-top font-bold text-[#159758]">
                      ৳{order.total.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
                          ORDER_STATUS_BADGE[order.status]
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex items-center gap-2">
                        <select
                          aria-label={`Update status for ${order.id}`}
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) =>
                            handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="h-8 rounded-md border border-[#dfe3e8] bg-white px-2 text-[12px] font-medium text-[#212b36] focus:border-[#159758] focus:outline-none disabled:opacity-60"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="h-8 cursor-pointer rounded-md border border-[#dfe3e8] px-2.5 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8]"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={() => handleDeleteOrder(order.id)}
                          className="h-8 cursor-pointer rounded-md bg-rose-50 px-2.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#212b36]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-bold text-[#212b36]">
                  Order {selectedOrder.id}
                </h3>
                <p className="text-[12px] text-[#637381]">
                  {formatDashboardDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  ORDER_STATUS_BADGE[selectedOrder.status]
                }`}
              >
                {selectedOrder.status}
              </span>
            </div>

            <div className="mt-4 space-y-2.5 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4 text-[13px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#637381]">Customer</span>
                <span className="font-semibold text-[#212b36]">
                  {selectedOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#637381]">Phone</span>
                <a
                  href={buildTelHref(selectedOrder.phone)}
                  className="font-semibold text-[#159758] hover:underline"
                >
                  {selectedOrder.phone}
                </a>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#637381]">Address</span>
                <span className="text-right font-medium text-[#212b36]">
                  {selectedOrder.address}
                </span>
              </div>
              {selectedOrder.notes && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#637381]">Note</span>
                  <span className="text-right text-[#212b36]">
                    {selectedOrder.notes}
                  </span>
                </div>
              )}
              <div className="border-t border-[#dfe3e8] pt-2.5 flex justify-between gap-2">
                <span className="text-[#637381]">
                  {selectedOrder.productName} ({selectedOrder.variant} × {selectedOrder.quantity})
                </span>
                <span className="font-semibold text-[#212b36]">
                  ৳
                  {(
                    selectedOrder.subtotal ??
                    selectedOrder.total - (selectedOrder.deliveryCharge ?? 60)
                  ).toLocaleString("en-US")}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#637381]">
                  Delivery ({selectedOrder.deliveryArea})
                </span>
                <span className="font-semibold text-[#212b36]">
                  ৳{(selectedOrder.deliveryCharge ?? 60).toLocaleString("en-US")}
                </span>
              </div>
              <div className="border-t border-[#dfe3e8] pt-2.5 flex justify-between gap-2 text-[15px]">
                <span className="font-semibold text-[#212b36]">Total COD</span>
                <span className="font-bold text-[#159758]">
                  ৳{selectedOrder.total.toLocaleString("en-US")}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="mt-5 h-10 w-full cursor-pointer rounded-lg bg-[#212b36] text-[13px] font-semibold text-white hover:bg-[#334155]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
