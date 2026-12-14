import type { MetadataRoute } from "next";
import {
  extractAllProductSeoImages,
  toAbsoluteImageUrl,
} from "@/lib/image-seo";
import { getCachedSeoStorefront } from "@/lib/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  try {
    const { product, lastModified } = await getCachedSeoStorefront();
    const absoluteImages = extractAllProductSeoImages(product).map((img) =>
      toAbsoluteImageUrl(img, siteUrl)
    );

    return [
      {
        url: siteUrl,
        lastModified,
        changeFrequency: "daily",
        priority: 1.0,
        images: absoluteImages,
      },
    ];
  } catch {
    return [
      {
        url: siteUrl,
        changeFrequency: "daily",
        priority: 1.0,
      },
    ];
  }
}
