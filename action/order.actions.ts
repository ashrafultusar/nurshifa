"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { auth } from "@/auth";
import {
  appendAuditLog,
  createOrder,
  deleteOrderById,
  OrderRecord,
  OrderStatus,
  recordBlockedOrderAttempt,
  updateOrderStatus,
} from "@/db/store";
import {
  DEVICE_COOKIE_MAX_AGE,
  DEVICE_COOKIE_NAME,
} from "@/lib/device-fingerprint";
import { evaluateFakeOrder } from "@/lib/fake-order-guard";
import { sendMetaCapiPurchase } from "@/lib/meta-capi";
import { getCachedGuardSettings, getCachedStorefrontData } from "@/lib/queries";
import { sanitizeText } from "@/lib/validation";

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

export async function placeOrderAction(input: {
  customerName: string;
  phone: string;
  address: string;
  notes?: string;
  variantId: string;
  quantity: number;
  deliveryAreaId: string;
  website?: string;
  deviceToken?: string;
}): Promise<{
  ok: boolean;
  order?: OrderRecord;
  error?: string;
  blockedReason?: string;
}> {
  try {
    const customerName = sanitizeText(input.customerName, 100);
    const phone = sanitizeText(input.phone, 24);
    const address = sanitizeText(input.address, 240);
    const notes = sanitizeText(input.notes, 300);
    const variantId = sanitizeText(input.variantId, 32);
    const deliveryAreaId = sanitizeText(input.deliveryAreaId, 64);
    const honeypot = sanitizeText(input.website, 100);
    const deviceToken = sanitizeText(input.deviceToken, 128);
    const quantity = Number(input.quantity);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { ok: false, error: "Quantity must be between 1 and 20." };
    }

    // Parallelize request context + in-memory cached storefront & guard settings
    const [reqHeaders, reqCookies, storefront, settings] = await Promise.all([
      headers(),
      cookies(),
      getCachedStorefrontData(),
      getCachedGuardSettings(),
    ]);

    const { product, deliveryAreas: activeAreas } = storefront;
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant || !variant.inStock) {
      return { ok: false, error: "Selected variant is currently unavailable." };
    }

    const area = activeAreas.find((a) => a.id === deliveryAreaId);
    if (!area) {
      return {
        ok: false,
        error: "Selected delivery area is unavailable.",
      };
    }

    const deviceCookieValue = reqCookies.get(DEVICE_COOKIE_NAME)?.value;

    const guardResult = await evaluateFakeOrder({
      customerName,
      phone,
      address,
      honeypot,
      deviceToken,
      deviceCookieValue,
      forwardedFor: reqHeaders.get("x-forwarded-for"),
      realIp: reqHeaders.get("x-real-ip"),
      preloadedSettings: settings,
      deferBlockedLog: (attempt) => {
        after(async () => {
          await recordBlockedOrderAttempt(attempt);
        });
      },
    });

    if (!guardResult.allowed) {
      return {
        ok: false,
        error:
          guardResult.userMessage ??
          "অর্ডারটি যাচাইকরণে পাস করেনি। অনুগ্রহ করে সঠিক তথ্য দিন।",
        blockedReason: guardResult.reason,
      };
    }

    const subtotal = variant.price * quantity;
    const total = subtotal + area.charge;

    const order = await createOrder({
      customerName,
      phone: guardResult.normalizedPhone,
      normalizedPhone: guardResult.normalizedPhone,
      clientIpHash: guardResult.ipHash,
      deviceHash: guardResult.deviceIdentity.deviceHash,
      clientDeviceTokenHash: guardResult.deviceIdentity.clientDeviceTokenHash,
      address,
      notes,
      productName: product.name,
      variant: variant.label,
      quantity,
      deliveryArea: area.label,
      deliveryCharge: area.charge,
      subtotal,
      total,
      skipAuditLog: true,
    });

    if (guardResult.deviceIdentity.shouldSetCookie) {
      reqCookies.set(
        DEVICE_COOKIE_NAME,
        guardResult.deviceIdentity.signedCookieValue,
        {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: DEVICE_COOKIE_MAX_AGE,
        }
      );
    }

    const referer = reqHeaders.get("referer") ?? undefined;
    after(async () => {
      await Promise.allSettled([
        appendAuditLog({
          action: "ORDER_CREATED",
          actorEmail: guardResult.normalizedPhone,
          target: order.id,
          detail: `New COD order (${variant.label} × ${quantity}) • ৳${total}`,
          severity: "info",
        }),
        sendMetaCapiPurchase({
          orderId: order.id,
          phone: guardResult.normalizedPhone,
          total,
          productName: product.name,
          variant: variant.label,
          quantity,
          sourceUrl: referer,
          preloadedSettings: settings,
        }),
      ]);
      revalidatePath("/my-nursshifa-dashboard", "layout");
    });

    return { ok: true, order };
  } catch {
    return { ok: false, error: "Failed to submit order." };
  }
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
