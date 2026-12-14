import type { SingleProduct } from "@/data/product";

/**
 * Tiny brand-tinted SVG blur placeholder (under 250 bytes) for instant,
 * zero-layout-shift image loading without external network requests.
 */
export const DEFAULT_IMAGE_BLUR_DATA_URL =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%23f1f9f3'/%3E%3C/svg%3E";

/**
 * Returns true when an image URL should bypass Next.js Image Optimization API
 * (inline data/blob URLs, SVGs, or insecure http:// URLs).
 */
export function shouldSkipNextImageOptimization(src: string): boolean {
  const clean = src.trim().toLowerCase();
  if (!clean) return true;
  if (
    clean.startsWith("data:") ||
    clean.startsWith("blob:") ||
    clean.startsWith("http://")
  ) {
    return true;
  }
  return /\.svg($|\?|#)/i.test(clean);
}

/**
 * Converts a relative asset path or remote URL into an absolute URL for SEO metadata,
 * OpenGraph tags, sitemaps, and JSON-LD structured data.
 */
export function toAbsoluteImageUrl(
  pathOrUrl: string,
  siteUrl: string
): string {
  const trimmed = pathOrUrl.trim();
  const base = siteUrl.replace(/\/$/, "");
  if (!trimmed) return `${base}/images/primal-gold.webp`;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `${base}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

export function buildProductImageAlt(
  productName: string,
  index = 0,
  total = 1
): string {
  const cleanName = productName.trim() || "Nurshifa Product";
  if (total <= 1 || index === 0) {
    return cleanName;
  }
  return `${cleanName} — গ্যালারি ছবি ${index + 1}`;
}

export function buildDescriptionImageAlt(
  title: string | undefined,
  productName: string,
  index: number
): string {
  const cleanTitle = title?.replace(/[:\-]+$/g, "").trim();
  const shortName =
    productName.split("-")[0]?.split("(")[0]?.trim() || productName || "Product";
  if (cleanTitle) {
    return `${shortName} — ${cleanTitle} (${index + 1})`;
  }
  return `${shortName} — বিস্তারিত ও ল্যাব টেস্ট ছবি ${index + 1}`;
}

/**
 * Extracts all unique SEO-indexable product & description image URLs for sitemaps and schema.
 */
export function extractAllProductSeoImages(product: SingleProduct): string[] {
  const urls: string[] = [];
  const pushUnique = (raw?: string) => {
    const clean = raw?.trim();
    if (!clean) return;
    if (clean.startsWith("data:") || clean.startsWith("blob:")) return;
    if (!urls.includes(clean)) urls.push(clean);
  };

  if (Array.isArray(product.images) && product.images.length > 0) {
    for (const img of product.images) pushUnique(img);
  }
  pushUnique(product.image);

  const rich = product.richDescription;
  if (rich) {
    if (Array.isArray(rich.descriptionImages)) {
      for (const img of rich.descriptionImages) pushUnique(img);
    }
    pushUnique(rich.descriptionImage);
    if (rich.useCustomHtml && rich.customHtml) {
      const imgMatches = rich.customHtml.matchAll(
        /<img\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
      );
      for (const match of imgMatches) {
        pushUnique(match[1] ?? match[2]);
      }
    }
  }

  return urls;
}
