"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { auth } from "@/auth";
import {
  deleteOrderById,
  OrderRecord,
  OrderStatus,
  updateOrderStatus,
} from "@/db/store";
import { DEVICE_COOKIE_NAME } from "@/lib/device-fingerprint";
import { placeOrderCore, type PlaceOrderInput } from "@/lib/place-order";

const ALLOWED_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

async function requireAdminEmail(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session.user.email ?? "admin";
}

export async function placeOrderAction(input: PlaceOrderInput): Promise<{
  ok: boolean;
  order?: OrderRecord;
  error?: string;
  blockedReason?: string;
}> {
  const [reqHeaders, reqCookies] = await Promise.all([headers(), cookies()]);
  const result = await placeOrderCore({
    input,
    deviceCookieValue: reqCookies.get(DEVICE_COOKIE_NAME)?.value,
    forwardedFor: reqHeaders.get("x-forwarded-for"),
    realIp: reqHeaders.get("x-real-ip"),
    sourceUrl: reqHeaders.get("referer") ?? undefined,
  });

  if (result.deviceCookie) {
    reqCookies.set(result.deviceCookie.name, result.deviceCookie.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: result.deviceCookie.maxAge,
    });
  }

  return {
    ok: result.ok,
    order: result.order,
    error: result.error,
    blockedReason: result.blockedReason,
  };
}

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus
): Promise<{ ok: boolean; order?: OrderRecord; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  if (!ALLOWED_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid order status." };
  }

  const updated = await updateOrderStatus(orderId, status, actorEmail);
  if (!updated) {
    return { ok: false, error: "Order not found." };
  }

  revalidatePath("/my-nursshifa-dashboard", "layout");
  return { ok: true, order: updated };
}

export async function deleteOrderAction(
  orderId: string
): Promise<{ ok: boolean; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const deleted = await deleteOrderById(orderId, actorEmail);
  if (!deleted) {
    return { ok: false, error: "Order not found." };
  }

  revalidatePath("/my-nursshifa-dashboard", "layout");
  return { ok: true };
}
