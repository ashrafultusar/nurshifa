import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { auth } from "@/auth";
import { DELIVERY_AREAS, DeliveryArea, SingleProduct } from "@/data/product";
import {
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
 * Cached SEO metadata query for generateMetadata() (compatible with Cache Components).
 */
export async function getCachedSeoStorefront() {
  "use cache";
  cacheTag("seo");
  cacheLife("minutes");
  const [product, siteConfig] = await Promise.all([
    getSingleProduct(),
    getPublicSiteProfile(),
  ]);
  return { product, siteConfig };
}

/**
 * Live uncached GET query for all storefront data from MongoDB.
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
