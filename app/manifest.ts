import type { MetadataRoute } from "next";
import { SINGLE_PRODUCT, SITE_CONFIG } from "@/data/product";
import { shouldSkipNextImageOptimization } from "@/lib/image-seo";
import { getCachedSeoStorefront } from "@/lib/queries";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let brandName = SITE_CONFIG.brandName;
  let productTitle = SINGLE_PRODUCT.name;
  let description =
    SINGLE_PRODUCT.seoDescription ||
    "Pure organic honey, nuts & herbal superfood blend — Cash on Delivery across Bangladesh.";
  let logoUrl = "";

  try {
    const data = await getCachedSeoStorefront();
    brandName = data.siteConfig.brandName || brandName;
    productTitle = data.product.name || productTitle;
    logoUrl = data.siteConfig.logoUrl?.trim() || "";
    description =
      data.product.seoDescription ||
      data.product.description ||
      data.product.subtitle ||
      description;
  } catch {
    // Fallback to defaults during offline build if DB is unreachable
  }

  const icons: MetadataRoute.Manifest["icons"] = [
    {
      src: "/favicon.ico",
      sizes: "any",
      type: "image/x-icon",
    },
  ];

  if (logoUrl && !shouldSkipNextImageOptimization(logoUrl)) {
    icons.push({
      src: logoUrl,
      sizes: "512x512",
      type: "image/png",
    });
  }

  return {
    name: `${brandName} — ${productTitle}`,
    short_name: brandName,
    description,
    start_url: "/",
    display: "standalone",
    background_color: "#f1f9f3",
    theme_color: "#159758",
    icons,
  };
}
