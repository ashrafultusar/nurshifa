"use client";

import React, { useMemo, useState } from "react";
import type { BlockedOrderAttemptRecord, OrderRecord, OrderStatus } from "@/db/store";

interface OverviewChartsProps {
  orders: OrderRecord[];
  blockedAttempts: BlockedOrderAttemptRecord[];
  statusCounts: Record<OrderStatus, number>;
  zoneStats: Array<{ zone: string; count: number; revenue: number }>;
}

const STATUS_META: Array<{
  status: OrderStatus;
  color: string;
  bgClass: string;
}> = [
  { status: "Pending", color: "#f59e0b", bgClass: "bg-amber-500" },
  { status: "Confirmed", color: "#159758", bgClass: "bg-[#159758]" },
  { status: "Shipped", color: "#0ea5e9", bgClass: "bg-sky-500" },
  { status: "Delivered", color: "#10b981", bgClass: "bg-emerald-500" },
  { status: "Cancelled", color: "#f43f5e", bgClass: "bg-rose-500" },
];

function formatDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatShortLabel(d: Date): string {
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

export function OverviewCharts({
  orders,
  blockedAttempts,
  statusCounts,
  zoneStats,
}: OverviewChartsProps) {
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<OrderStatus | null>(null);

  // Graph 1: 7-Day Revenue & Orders Trend (deterministic from order timestamps)
  const dailyTrend = useMemo(() => {
    const parsedOrders = orders
      .map((o) => {
        const dt = new Date(o.createdAt);
        return Number.isNaN(dt.getTime()) ? null : { ...o, dt };
      })
      .filter((x): x is OrderRecord & { dt: Date } => x !== null);

    let anchorTime = Date.UTC(2026, 11, 13);
    for (const item of parsedOrders) {
      if (item.dt.getTime() > anchorTime) {
        anchorTime = item.dt.getTime();
      }
    }
    const anchorDate = new Date(anchorTime);

    const days: Array<{
      key: string;
      label: string;
      revenue: number;
      ordersCount: number;
    }> = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(anchorDate);
      d.setDate(d.getDate() - offset);
      days.push({
        key: formatDayKey(d),
        label: formatShortLabel(d),
        revenue: 0,
        ordersCount: 0,
      });
    }

    const dayMap = new Map(days.map((item) => [item.key, item]));
    for (const item of parsedOrders) {
      const bucket = dayMap.get(formatDayKey(item.dt));
      if (!bucket) continue;
      bucket.ordersCount += 1;
      if (item.status !== "Cancelled") {
        bucket.revenue += item.total;
      }
    }

    const maxRevenue = Math.max(...days.map((d) => d.revenue), 100);
    return { days, maxRevenue };
  }, [orders]);

  // Graph 2: Order Status Donut Segments
  const donutData = useMemo(() => {
    const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;

    const segments = STATUS_META.reduce<
      Array<{
        status: OrderStatus;
        color: string;
        bgClass: string;
        count: number;
        pctPercent: number;
        strokeLength: number;
        strokeOffset: number;
        nextStart: number;
      }>
    >((acc, meta) => {
      const startPct =
        acc.length > 0 ? acc[acc.length - 1].nextStart : 0;
      const count = statusCounts[meta.status] ?? 0;
      const pct = total > 0 ? count / total : 0;
      acc.push({
        ...meta,
        count,
        pctPercent: Math.round(pct * 100),
        strokeLength: pct * circumference,
        strokeOffset: -startPct * circumference,
        nextStart: startPct + pct,
      });
      return acc;
    }, []);

    return { total, radius, circumference, segments };
  }, [statusCounts]);

  // Graph 3: Pack Variant Breakdown + Guard Ratio
  const variantStats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== "Cancelled");
    const map = new Map<
      string,
      { label: string; units: number; revenue: number }
    >();
    for (const o of validOrders) {
      const prev = map.get(o.variant) ?? {
        label: o.variant,
        units: 0,
        revenue: 0,
      };
      prev.units += o.quantity;
      prev.revenue += o.total;
      map.set(o.variant, prev);
    }
    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
    const maxRev = Math.max(...list.map((v) => v.revenue), 1);
    return { list, maxRev };
  }, [orders]);

  const maxZoneRevenue = Math.max(...zoneStats.map((z) => z.revenue), 1);
  const totalAttempts = orders.length + blockedAttempts.length;
  const blockedRatio =
    totalAttempts > 0
      ? Math.round((blockedAttempts.length / totalAttempts) * 100)
      : 0;

  const activeDay =
    hoveredDayIdx !== null
      ? dailyTrend.days[hoveredDayIdx]
      : dailyTrend.days[dailyTrend.days.length - 1];

  const chartW = 520;
  const chartH = 190;
  const padL = 12;
  const padR = 12;
  const padT = 18;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const slotW = innerW / dailyTrend.days.length;
  const barW = Math.min(36, slotW * 0.56);

  const linePoints = dailyTrend.days
    .map((d, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const ratio = d.revenue / dailyTrend.maxRevenue;
      const cy = padT + innerH - ratio * innerH;
      return `${cx},${cy}`;
    })
    .join(" ");

  const activeStatusMeta = hoveredStatus
    ? donutData.segments.find((s) => s.status === hoveredStatus)
    : null;

  return (
    <div className="space-y-6">
      {/* Row: Graph 1 (7-Day Revenue & Order Trend) + Graph 2 (Order Status Donut) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Graph 1: Revenue & Order Trend */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-bold text-[#212b36]">
                7-Day Revenue &amp; Order Trend
              </h2>
              <p className="text-[13px] text-[#637381]">
                Daily valid revenue (BDT) &amp; order activity • Hover bars for details
              </p>
            </div>
            {activeDay && (
              <div className="rounded-xl border border-[#dfe3e8] bg-[#f9fafb] px-3.5 py-2 text-right">
                <p className="text-[12px] font-semibold text-[#637381]">
                  {activeDay.label} ({activeDay.ordersCount}{" "}
                  {activeDay.ordersCount === 1 ? "order" : "orders"})
                </p>
                <p className="text-[16px] font-bold text-[#159758]">
                  ৳{activeDay.revenue.toLocaleString("en-US")}
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-52 w-full min-w-[420px]"
              role="img"
              aria-label="7-day revenue bar and trend chart"
            >
              {/* Horizontal dashed gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = padT + innerH - step * innerH;
                return (
                  <line
                    key={step}
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="#eef2f6"
                    strokeDasharray={step === 0 ? undefined : "4 4"}
                    strokeWidth="1"
                  />
                );
              })}

              {/* Bars */}
              {dailyTrend.days.map((d, idx) => {
                const ratio = d.revenue / dailyTrend.maxRevenue;
                const h = Math.max(d.revenue > 0 ? 8 : 3, ratio * innerH);
                const x = padL + idx * slotW + (slotW - barW) / 2;
                const y = padT + innerH - h;
                const isActive =
                  hoveredDayIdx === idx ||
                  (hoveredDayIdx === null && idx === dailyTrend.days.length - 1);

                return (
                  <g
                    key={d.key}
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onMouseLeave={() => setHoveredDayIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx={6}
                      fill={
                        d.revenue === 0
                          ? "#e5e7eb"
                          : isActive
                            ? "#159758"
                            : "#86efac"
                      }
                      className="transition-colors duration-150"
                    />
                    {d.revenue > 0 && (
                      <text
                        x={x + barW / 2}
                        y={Math.max(12, y - 5)}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill={isActive ? "#007b55" : "#637381"}
                      >
                        ৳{d.revenue.toLocaleString("en-US")}
                      </text>
                    )}
                    <text
                      x={x + barW / 2}
                      y={chartH - 7}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight={isActive ? "700" : "500"}
                      fill={isActive ? "#212b36" : "#637381"}
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}

              {/* Smooth trend polyline connecting revenue peaks */}
              <polyline
                fill="none"
                stroke="#007b55"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePoints}
                opacity="0.7"
                pointerEvents="none"
              />
            </svg>
          </div>
        </div>

        {/* Graph 2: Order Status Donut Chart */}
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <h2 className="text-[18px] font-bold text-[#212b36]">
            Order Status Breakdown
          </h2>
          <p className="text-[13px] text-[#637381]">
            Live fulfillment share across {donutData.total} orders
          </p>

          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row xl:flex-col">
            <div className="relative h-36 w-36 shrink-0">
              <svg
                viewBox="0 0 144 144"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label="Order status donut chart"
              >
                <circle
                  cx="72"
                  cy="72"
                  r={donutData.radius}
                  fill="transparent"
                  stroke="#f1f5f9"
                  strokeWidth="18"
                />
                {donutData.segments.map((seg) => {
                  if (seg.count === 0) return null;
                  const dimmed =
                    hoveredStatus !== null && hoveredStatus !== seg.status;
                  return (
                    <circle
                      key={seg.status}
                      cx="72"
                      cy="72"
                      r={donutData.radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={hoveredStatus === seg.status ? "21" : "18"}
                      strokeDasharray={`${seg.strokeLength} ${donutData.circumference}`}
                      strokeDashoffset={seg.strokeOffset}
                      opacity={dimmed ? 0.35 : 1}
                      onMouseEnter={() => setHoveredStatus(seg.status)}
                      onMouseLeave={() => setHoveredStatus(null)}
                      className="cursor-pointer transition-all duration-150"
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[22px] font-bold text-[#212b36]">
                  {activeStatusMeta ? activeStatusMeta.count : donutData.total}
                </span>
                <span className="text-[11.5px] font-semibold text-[#637381]">
                  {activeStatusMeta
                    ? `${activeStatusMeta.status} (${activeStatusMeta.pctPercent}%)`
                    : "Total Orders"}
                </span>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 text-[13px] sm:flex-1 xl:w-full">
              {donutData.segments.map((seg) => (
                <button
                  key={seg.status}
                  type="button"
                  onMouseEnter={() => setHoveredStatus(seg.status)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    hoveredStatus === seg.status
                      ? "border-[#159758] bg-[#f1f9f3]"
                      : "border-[#dfe3e8] bg-[#f9fafb]"
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-medium text-[#212b36]">
                    <span className={`h-2.5 w-2.5 rounded-full ${seg.bgClass}`} />
                    {seg.status}
                  </span>
                  <span className="font-bold text-[#212b36]">{seg.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Graph 3: Delivery Zone Revenue Comparison + Variant & Guard Graph */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <h2 className="text-[18px] font-bold text-[#212b36]">
            Delivery Zone Revenue Graph
          </h2>
          <p className="text-[13px] text-[#637381]">
            Revenue &amp; order distribution across active delivery areas
          </p>

          <div className="mt-4 space-y-4">
            {zoneStats.map((z) => {
              const widthPct = Math.round((z.revenue / maxZoneRevenue) * 100);
              return (
                <div key={z.zone}>
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="font-bold text-[#212b36]">
                      {z.zone}{" "}
                      <span className="font-normal text-[#637381]">
                        ({z.count} orders)
                      </span>
                    </span>
                    <span className="font-bold text-[#159758]">
                      ৳{z.revenue.toLocaleString("en-US")}
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#f1f5f9]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#159758] to-[#22c55e] transition-all duration-300"
                      style={{ width: `${Math.max(z.revenue > 0 ? 6 : 0, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#dfe3e8] bg-white p-5">
          <h2 className="text-[18px] font-bold text-[#212b36]">
            Pack Variant Sales &amp; Fraud Shield
          </h2>
          <p className="text-[13px] text-[#637381]">
            Top-selling pack sizes vs Fake Order Blocker protection rate
          </p>

          <div className="mt-4 space-y-3.5">
            {variantStats.list.length === 0 ? (
              <p className="text-[14px] text-[#637381]">
                No valid orders recorded yet.
              </p>
            ) : (
              variantStats.list.map((v) => {
                const widthPct = Math.round(
                  (v.revenue / variantStats.maxRev) * 100
                );
                return (
                  <div key={v.label}>
                    <div className="flex items-center justify-between text-[14px]">
                      <span className="font-bold text-[#212b36]">
                        {v.label}{" "}
                        <span className="font-normal text-[#637381]">
                          ({v.units} units sold)
                        </span>
                      </span>
                      <span className="font-bold text-[#212b36]">
                        ৳{v.revenue.toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#f1f5f9]">
                      <div
                        className="h-full rounded-full bg-[#0ea5e9] transition-all duration-300"
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}

            <div className="mt-2 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-3.5">
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="font-semibold text-[#212b36]">
                  Fake Order Guard Shield
                </span>
                <span className="font-bold text-rose-600">
                  {blockedAttempts.length} blocked ({blockedRatio}% of traffic)
                </span>
              </div>
              <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-[#159758]/25">
                <div
                  className="h-full bg-[#159758]"
                  style={{ width: `${100 - blockedRatio}%` }}
                />
                <div
                  className="h-full bg-rose-500"
                  style={{ width: `${blockedRatio}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[12px] text-[#637381]">
                <span>Valid Orders: {orders.length}</span>
                <span>Blocked Attempts: {blockedAttempts.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
