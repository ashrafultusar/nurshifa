import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { auth } from "@/auth";
import { DELIVERY_AREAS, DeliveryArea, SingleProduct } from "@/data/product";
import {
  AdminSettingsConfig,
  getAdminSettings,
  getDeliveryAreas,
  getPublicSiteProfile,
  getPublicTrackingConfig,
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
  return { product, siteConfig };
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

  const [product, deliveryAreas, trackingConfig, siteConfig] =
    await Promise.all([
      getSingleProduct(),
      getDeliveryAreas(true),
      getPublicTrackingConfig(),
      getPublicSiteProfile(),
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
 * Uncached live storefront query (used only when dynamic request-time bypass is needed).
 */
export async function getLiveStorefrontData(): Promise<StorefrontPayload> {
  await connection();
  const [product, deliveryAreas, trackingConfig, siteConfig] =
    await Promise.all([
      getSingleProduct(),
      getDeliveryAreas(true),
      getPublicTrackingConfig(),
      getPublicSiteProfile(),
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
