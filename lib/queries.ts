import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { auth } from "@/auth";
import { DELIVERY_AREAS, DeliveryArea, SingleProduct } from "@/data/product";
import {
  AdminNavCounts,
  AdminSettingsConfig,
  CheckoutValidationSnapshot,
  getAdminBlockedAttempts,
  getAdminNavCounts,
  getAdminOrdersList,
  getAdminSecurityData,
  getAdminSettings,
  getCheckoutValidationSnapshot,
  getDeliveryAreas,
  getPublicSiteProfile,
  getPublicStorefrontSettings,
  getSingleProduct,
  getStoreSnapshot,
  PublicTrackingConfig,
  SiteProfileConfig,
} from "@/db/store";

export interface StorefrontPayload {
  product: SingleProduct;
  deliveryAreas: DeliveryArea[];
  trackingConfig: PublicTrackingConfig;
  siteConfig: SiteProfileConfig;
}

/**
 * Cached SEO metadata query for generateMetadata(), sitemap, and manifest.
 */
export async function getCachedSeoStorefront() {
  "use cache";
  cacheTag("seo", "storefront");
  cacheLife("hours");
  const [product, siteConfig] = await Promise.all([
    getSingleProduct(),
    getPublicSiteProfile(),
  ]);
  return {
    product,
    siteConfig,
    lastModified: new Date().toISOString(),
  };
}

/**
 * High-speed cached storefront query from MongoDB.
 * Instantly invalidated via updateTag("storefront") whenever Admin updates
 * product details, images, delivery charges, tracking pixels, or contact info.
 */
export async function getCachedStorefrontData(): Promise<StorefrontPayload> {
  "use cache";
  cacheTag("storefront", "seo");
  cacheLife("hours");

  const [product, deliveryAreas, { trackingConfig, siteConfig }] =
    await Promise.all([
      getSingleProduct(),
      getDeliveryAreas(true),
      getPublicStorefrontSettings(),
    ]);

  return {
    product,
    deliveryAreas:
      deliveryAreas.length > 0 ? deliveryAreas : DELIVERY_AREAS,
    trackingConfig,
    siteConfig,
  };
}

/**
 * Cached admin settings (guard rules, hotline, tracking) for fast order validation.
 * Instantly invalidated via updateTag("settings") whenever Admin saves rules.
 */
export async function getCachedGuardSettings(): Promise<AdminSettingsConfig> {
  "use cache";
  cacheTag("settings", "storefront");
  cacheLife("hours");
  return getAdminSettings();
}

/**
 * Ultra-lightweight cached checkout validation payload (no rich HTML or footer copy).
 */
export async function getCachedCheckoutValidationData(): Promise<CheckoutValidationSnapshot> {
  "use cache";
  cacheTag("storefront", "settings");
  cacheLife("hours");
  return getCheckoutValidationSnapshot();
}

/**
 * Uncached live storefront query (used only when dynamic request-time bypass is needed).
 */
export async function getLiveStorefrontData(): Promise<StorefrontPayload> {
  await connection();
  const [product, deliveryAreas, { trackingConfig, siteConfig }] =
    await Promise.all([
      getSingleProduct(),
      getDeliveryAreas(true),
      getPublicStorefrontSettings(),
    ]);

  return {
    product,
    deliveryAreas:
      deliveryAreas.length > 0 ? deliveryAreas : DELIVERY_AREAS,
    trackingConfig,
    siteConfig,
  };
}

export async function getAdminShellSession(): Promise<{
  currentAdmin: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  counts: AdminNavCounts;
} | null> {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  const counts = await getAdminNavCounts();
  return {
    currentAdmin: {
      id: session.user.id,
      name: session.user.name ?? "Admin",
      email: session.user.email ?? "",
      role: session.user.role,
    },
    counts,
  };
}

export async function getAdminOrdersData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") return null;
  return getAdminOrdersList();
}

export async function getAdminProductData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") return null;
  return getSingleProduct();
}

export async function getAdminDeliveryData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") return null;
  return getDeliveryAreas(false);
}

export async function getAdminSettingsData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") return null;
  return getAdminSettings();
}

export async function getAdminFakeGuardData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") return null;
  const [settings, blockedAttempts] = await Promise.all([
    getAdminSettings(),
    getAdminBlockedAttempts(),
  ]);
  return { settings, blockedAttempts };
}

export async function getAdminSecurityPageData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") return null;
  const security = await getAdminSecurityData();
  return {
    ...security,
    currentAdminId: session.user.id,
  };
}

/**
 * Live uncached GET query for the RBAC-protected Admin Dashboard.
 */
export async function getAdminDashboardData() {
  await connection();
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  const snapshot = await getStoreSnapshot();
  return {
    snapshot,
    currentAdmin: {
      id: session.user.id,
      name: session.user.name ?? "Admin",
      email: session.user.email ?? "",
      role: session.user.role,
    },
  };
}
