import type { MetadataRoute } from "next";
import { getCachedSeoStorefront } from "@/lib/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  try {
    const { product } = await getCachedSeoStorefront();
    const gallery = product.images?.length ? product.images : [product.image];
    const absoluteImages = gallery.map((img) =>
      img.startsWith("http://") || img.startsWith("https://")
        ? img
        : `${siteUrl}${img.startsWith("/") ? "" : "/"}${img}`
    );

    return [
      {
        url: siteUrl,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1.0,
        images: absoluteImages,
      },
    ];
  } catch {
    return [
      {
        url: siteUrl,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1.0,
      },
    ];
  }
}
