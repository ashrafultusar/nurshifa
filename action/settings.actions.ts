"use server";

import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { auth } from "@/auth";
import {
  AdminSettingsConfig,
  blockOrUnblockPhone,
  updateFakeGuardSettings,
  updateSiteProfile,
  updateTrackingSettings,
} from "@/db/store";
import { normalizeBdPhone } from "@/lib/fake-order-guard";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { BD_PHONE_REGEX, EMAIL_REGEX, sanitizeText } from "@/lib/validation";

const LOGO_ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
]);
const LOGO_MAX_BYTES = 4 * 1024 * 1024;

const META_PIXEL_REGEX = /^\d{10,20}$/;
const GTM_REGEX = /^GTM-[A-Z0-9]{4,14}$/i;
const GA4_REGEX = /^G-[A-Z0-9]{6,16}$/i;
const TIKTOK_PIXEL_REGEX = /^[A-Z0-9]{10,32}$/i;

async function requireAdminEmail(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session.user.email ?? "admin";
}

export async function updateTrackingSettingsAction(input: {
  metaPixelId: string;
  metaPixelEnabled: boolean;
  metaCapiToken: string;
  metaTestEventCode: string;
  gtmId: string;
  gtmEnabled: boolean;
  ga4MeasurementId: string;
  ga4Enabled: boolean;
  tiktokPixelId: string;
  tiktokPixelEnabled: boolean;
}): Promise<{ ok: boolean; settings?: AdminSettingsConfig; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const metaPixelId = sanitizeText(input.metaPixelId, 30);
  const metaPixelEnabled = Boolean(input.metaPixelEnabled);
  const metaCapiToken = sanitizeText(input.metaCapiToken, 400);
  const metaTestEventCode = sanitizeText(input.metaTestEventCode, 60);
  const gtmId = sanitizeText(input.gtmId, 30).toUpperCase();
  const gtmEnabled = Boolean(input.gtmEnabled);
  const ga4MeasurementId = sanitizeText(input.ga4MeasurementId, 30).toUpperCase();
  const ga4Enabled = Boolean(input.ga4Enabled);
  const tiktokPixelId = sanitizeText(input.tiktokPixelId, 40).toUpperCase();
  const tiktokPixelEnabled = Boolean(input.tiktokPixelEnabled);

  if (metaPixelId && !META_PIXEL_REGEX.test(metaPixelId)) {
    return {
      ok: false,
      error: "Invalid Meta Pixel ID (must be 10-20 digits).",
    };
  }
  if (gtmId && !GTM_REGEX.test(gtmId)) {
    return {
      ok: false,
      error: "Invalid GTM Container ID (expected format: GTM-XXXXXXX).",
    };
  }
  if (ga4MeasurementId && !GA4_REGEX.test(ga4MeasurementId)) {
    return {
      ok: false,
      error: "Invalid GA4 Measurement ID (expected format: G-XXXXXXXXXX).",
    };
  }
  if (tiktokPixelId && !TIKTOK_PIXEL_REGEX.test(tiktokPixelId)) {
    return {
      ok: false,
      error: "Invalid TikTok Pixel ID (alphanumeric, 10-32 chars).",
    };
  }

  const settings = await updateTrackingSettings(
    {
      metaPixelId,
      metaPixelEnabled: metaPixelEnabled && Boolean(metaPixelId),
      metaCapiToken,
      metaTestEventCode,
      gtmId,
      gtmEnabled: gtmEnabled && Boolean(gtmId),
      ga4MeasurementId,
      ga4Enabled: ga4Enabled && Boolean(ga4MeasurementId),
      tiktokPixelId,
      tiktokPixelEnabled: tiktokPixelEnabled && Boolean(tiktokPixelId),
    },
    actorEmail
  );

  updateTag("storefront");
  revalidateTag("seo", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/my-nursshifa-dashboard");
  return { ok: true, settings };
}

export async function updateFakeGuardSettingsAction(input: {
  fakeOrderGuardEnabled: boolean;
  oneOrderPerDevice24h: boolean;
  cooldownMinutes: number;
  maxOrdersPer24h: number;
  blockRepeatedDigits: boolean;
}): Promise<{ ok: boolean; settings?: AdminSettingsConfig; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const cooldownMinutes = Number(input.cooldownMinutes);
  const maxOrdersPer24h = Number(input.maxOrdersPer24h);

  if (
    !Number.isFinite(cooldownMinutes) ||
    cooldownMinutes < 1 ||
    cooldownMinutes > 1440
  ) {
    return {
      ok: false,
      error: "Cooldown minutes must be between 1 and 1440.",
    };
  }

  if (
    !Number.isFinite(maxOrdersPer24h) ||
    maxOrdersPer24h < 1 ||
    maxOrdersPer24h > 50
  ) {
    return {
      ok: false,
      error: "Max orders per 24h must be between 1 and 50.",
    };
  }

  const settings = await updateFakeGuardSettings(
    {
      fakeOrderGuardEnabled: Boolean(input.fakeOrderGuardEnabled),
      oneOrderPerDevice24h: Boolean(input.oneOrderPerDevice24h),
      cooldownMinutes,
      maxOrdersPer24h,
      blockRepeatedDigits: Boolean(input.blockRepeatedDigits),
    },
    actorEmail
  );

  revalidatePath("/my-nursshifa-dashboard");
  return { ok: true, settings };
}

export async function togglePhoneBlacklistAction(input: {
  phone: string;
  action: "block_phone" | "unblock_phone";
}): Promise<{ ok: boolean; settings?: AdminSettingsConfig; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const rawPhone = sanitizeText(input.phone, 24);
  const normalized = normalizeBdPhone(rawPhone);
  if (!BD_PHONE_REGEX.test(normalized)) {
    return { ok: false, error: "Valid 11-digit BD phone number required." };
  }

  const settings = await blockOrUnblockPhone(
    normalized,
    input.action === "block_phone",
    actorEmail
  );

  revalidatePath("/my-nursshifa-dashboard");
  return { ok: true, settings };
}

function sanitizeSafeHref(
  raw: string | undefined,
  fallback: string
): string {
  const cleaned = sanitizeText(raw, 300);
  if (!cleaned) return fallback;
  if (
    cleaned.startsWith("https://") ||
    cleaned.startsWith("http://") ||
    cleaned.startsWith("/") ||
    cleaned.startsWith("#") ||
    cleaned.startsWith("tel:") ||
    cleaned.startsWith("mailto:")
  ) {
    return cleaned;
  }
  return fallback;
}

export async function uploadSiteLogoAction(
  formData: FormData
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  try {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "Logo image file is required." };
    }

    if (!LOGO_ALLOWED_TYPES.has(file.type)) {
      return {
        ok: false,
        error: "Only PNG, JPG, WEBP, AVIF, or SVG logos are supported.",
      };
    }

    if (file.size > LOGO_MAX_BYTES) {
      return { ok: false, error: "Logo image must be 4MB or smaller." };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadImageToCloudinary(buffer, "nurshifa/logo");
    return { ok: true, url: uploaded.url };
  } catch {
    return { ok: false, error: "Logo upload to Cloudinary failed." };
  }
}

export async function updateSiteProfileAction(input: {
  brandName: string;
  logoUrl?: string;
  tagline: string;
  hotlineDisplay: string;
  telesalesNumbers?: Array<{ display: string }>;
  email: string;
  address: string;
  addressHref?: string;
  copyright: string;
  socials?: Array<{ name: string; href: string }>;
  trustSignals?: Array<{
    id: "natural" | "cod" | "delivery" | "trusted";
    label: string;
    xlOnly?: boolean;
  }>;
}): Promise<{ ok: boolean; settings?: AdminSettingsConfig; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const brandName = sanitizeText(input.brandName, 60);
  const logoUrl =
    input.logoUrl !== undefined
      ? sanitizeSafeHref(input.logoUrl, "")
      : undefined;
  const tagline = sanitizeText(input.tagline, 240);
  const hotlineDisplay = sanitizeText(input.hotlineDisplay, 32);
  const email = sanitizeText(input.email, 120);
  const address = sanitizeText(input.address, 240);
  const copyright = sanitizeText(input.copyright, 240);

  if (!brandName || !hotlineDisplay || !EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: "Brand name, hotline, and valid email are required.",
    };
  }

  const cleanPhone = hotlineDisplay.replace(/[^\d+]/g, "");
  const fallbackMapHref = address
    ? `https://maps.google.com/?q=${encodeURIComponent(address)}`
    : "#";
  const addressHref = sanitizeSafeHref(input.addressHref, fallbackMapHref);

  const telesalesNumbers = Array.isArray(input.telesalesNumbers)
    ? input.telesalesNumbers
        .map((item) => {
          const display = sanitizeText(item.display, 32);
          const digits = display.replace(/[^\d+]/g, "");
          return display && digits
            ? { display, href: `tel:${digits}` }
            : null;
        })
        .filter((x): x is { display: string; href: string } => x !== null)
    : undefined;

  const socials = Array.isArray(input.socials)
    ? input.socials
        .map((item) => {
          const name = sanitizeText(item.name, 40);
          const href = sanitizeSafeHref(item.href, "");
          return name && href ? { name, href } : null;
        })
        .filter((x): x is { name: string; href: string } => x !== null)
    : undefined;

  const allowedTrustIds = new Set(["natural", "cod", "delivery", "trusted"]);
  const trustSignals = Array.isArray(input.trustSignals)
    ? input.trustSignals
        .map((item) => {
          const label = sanitizeText(item.label, 50);
          if (!allowedTrustIds.has(item.id) || !label) return null;
          return {
            id: item.id,
            label,
            xlOnly: Boolean(item.xlOnly),
          };
        })
        .filter(
          (
            x
          ): x is {
            id: "natural" | "cod" | "delivery" | "trusted";
            label: string;
            xlOnly: boolean;
          } => x !== null
        )
    : undefined;

  const settings = await updateSiteProfile(
    {
      brandName,
      ...(logoUrl !== undefined ? { logoUrl } : {}),
      tagline,
      hotlineDisplay,
      hotlineHref: `tel:${cleanPhone}`,
      ...(telesalesNumbers !== undefined ? { telesalesNumbers } : {}),
      email,
      address,
      addressHref,
      copyright,
      ...(socials !== undefined ? { socials } : {}),
      ...(trustSignals !== undefined && trustSignals.length > 0
        ? { trustSignals }
        : {}),
    },
    actorEmail
  );

  updateTag("storefront");
  updateTag("seo");
  revalidateTag("seo", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/manifest.webmanifest");
  revalidatePath("/sitemap.xml");
  revalidatePath("/my-nursshifa-dashboard");
  return { ok: true, settings };
}
