import { revalidatePath } from "next/cache";
import { after } from "next/server";
import {
  appendAuditLog,
  createOrder,
  OrderRecord,
  recordBlockedOrderAttempt,
} from "@/db/store";
import {
  DEVICE_COOKIE_MAX_AGE,
  DEVICE_COOKIE_NAME,
} from "@/lib/device-fingerprint";
import { evaluateFakeOrder } from "@/lib/fake-order-guard";
import { sendMetaCapiPurchase } from "@/lib/meta-capi";
import { getCachedCheckoutValidationData } from "@/lib/queries";
import { sanitizeText } from "@/lib/validation";

export interface PlaceOrderInput {
  customerName: string;
  phone: string;
  address: string;
  notes?: string;
  variantId: string;
  quantity: number;
  deliveryAreaId: string;
  website?: string;
  deviceToken?: string;
}

export interface PlaceOrderResult {
  ok: boolean;
  order?: OrderRecord;
  error?: string;
  blockedReason?: string;
  deviceCookie?: {
    name: string;
    value: string;
    maxAge: number;
  };
}

export async function placeOrderCore(params: {
  input: PlaceOrderInput;
  deviceCookieValue?: string;
  forwardedFor?: string | null;
  realIp?: string | null;
  sourceUrl?: string;
}): Promise<PlaceOrderResult> {
  try {
    const { input } = params;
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

    const checkoutData = await getCachedCheckoutValidationData();
    const { productName, variants, deliveryAreas: activeAreas, settings } =
      checkoutData;

    const variant = variants.find((v) => v.id === variantId);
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

    const guardResult = await evaluateFakeOrder({
      customerName,
      phone,
      address,
      honeypot,
      deviceToken,
      deviceCookieValue: params.deviceCookieValue,
      forwardedFor: params.forwardedFor,
      realIp: params.realIp,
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
      productName,
      variant: variant.label,
      quantity,
      deliveryArea: area.label,
      deliveryCharge: area.charge,
      subtotal,
      total,
      skipAuditLog: true,
    });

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
          productName,
          variant: variant.label,
          quantity,
          sourceUrl: params.sourceUrl,
          preloadedSettings: settings,
        }),
      ]);
      revalidatePath("/my-nursshifa-dashboard", "layout");
    });

    return {
      ok: true,
      order,
      ...(guardResult.deviceIdentity.shouldSetCookie
        ? {
            deviceCookie: {
              name: DEVICE_COOKIE_NAME,
              value: guardResult.deviceIdentity.signedCookieValue,
              maxAge: DEVICE_COOKIE_MAX_AGE,
            },
          }
        : {}),
    };
  } catch {
    return { ok: false, error: "Failed to submit order." };
  }
}
