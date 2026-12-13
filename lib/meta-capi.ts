import crypto from "node:crypto";
import { AdminSettingsConfig, getAdminSettings } from "@/db/store";

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export async function sendMetaCapiPurchase(input: {
  orderId: string;
  phone: string;
  total: number;
  productName: string;
  variant: string;
  quantity: number;
  sourceUrl?: string;
  preloadedSettings?: AdminSettingsConfig;
}): Promise<void> {
  try {
    const settings = input.preloadedSettings ?? (await getAdminSettings());
    if (
      !settings.metaPixelEnabled ||
      !settings.metaPixelId ||
      !settings.metaCapiToken
    ) {
      return;
    }

    const normalizedDigits = input.phone.replace(/[^\d]/g, "");
    const phoneWithCountry = normalizedDigits.startsWith("88")
      ? normalizedDigits
      : `88${normalizedDigits}`;

    const payload: Record<string, unknown> = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: input.orderId,
          action_source: "website",
          event_source_url:
            input.sourceUrl || process.env.NEXT_PUBLIC_SITE_URL || undefined,
          user_data: {
            ph: [sha256(phoneWithCountry)],
            country: [sha256("bd")],
          },
          custom_data: {
            currency: "BDT",
            value: input.total,
            content_name: `${input.productName} (${input.variant})`,
            content_type: "product",
            num_items: input.quantity,
            order_id: input.orderId,
          },
        },
      ],
    };

    if (settings.metaTestEventCode) {
      payload.test_event_code = settings.metaTestEventCode;
    }

    await fetch(
      `https://graph.facebook.com/v20.0/${encodeURIComponent(settings.metaPixelId)}/events?access_token=${encodeURIComponent(settings.metaCapiToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  } catch {
    // Non-blocking: CAPI failure must never break customer order confirmation
  }
}
