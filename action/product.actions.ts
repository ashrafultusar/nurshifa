"use server";

import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { auth } from "@/auth";
import type { ProductRichDescription, SingleProduct } from "@/data/product";
import { updateSingleProduct } from "@/db/store";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { sanitizeRichHtml } from "@/lib/sanitize-html";
import { sanitizeText } from "@/lib/validation";

const MAX_BYTES = 50 * 1024 * 1024;

async function requireAdminEmail(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session.user.email ?? "admin";
}

export async function uploadProductImagesAction(
  formData: FormData
): Promise<{ ok: boolean; urls?: string[]; url?: string; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  try {
    const rawFiles = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((item): item is File => item instanceof File && item.size > 0);

    if (rawFiles.length === 0) {
      return { ok: false, error: "At least one image file is required." };
    }

    if (rawFiles.length > 20) {
      return {
        ok: false,
        error: "You can upload up to 20 images at once.",
      };
    }

    for (const file of rawFiles) {
      if (file.type && !file.type.startsWith("image/")) {
        return {
          ok: false,
          error: `Unsupported file "${file.name}". Please upload an image file.`,
        };
      }
      if (file.size > MAX_BYTES) {
        return {
          ok: false,
          error: `Image "${file.name}" exceeds the 50MB size limit.`,
        };
      }
    }

    const uploadedUrls: string[] = [];
    for (const file of rawFiles) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const uploaded = await uploadImageToCloudinary(buffer);
      uploadedUrls.push(uploaded.url);
    }

    return {
      ok: true,
      urls: uploadedUrls,
      url: uploadedUrls[0],
    };
  } catch {
    return { ok: false, error: "Image upload to Cloudinary failed." };
  }
}

function sanitizeStringList(list: unknown, maxItemLen = 300): string[] {
  if (!Array.isArray(list)) return [];
  return list.map((item) => sanitizeText(item, maxItemLen)).filter(Boolean);
}

export async function updateProductAction(input: {
  name: string;
  subtitle: string;
  description?: string;
  highlights?: string[];
  howToUse?: string;
  richDescription?: ProductRichDescription;
  image?: string;
  images?: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  variants: Array<{
    id: string;
    label: string;
    weightText: string;
    price: number;
    originalPrice: number;
    inStock: boolean;
  }>;
}): Promise<{ ok: boolean; product?: SingleProduct; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const name = sanitizeText(input.name, 200);
  const subtitle = sanitizeText(input.subtitle, 400);
  const description = sanitizeText(input.description, 5000);
  const howToUse = sanitizeText(input.howToUse, 3000);
  const fallbackImage = sanitizeText(input.image, 800);
  const seoTitle = sanitizeText(input.seoTitle, 200);
  const seoDescription = sanitizeText(input.seoDescription, 400);

  const rawRich = input.richDescription;
  const sanitizedDescImages = rawRich && Array.isArray(rawRich.descriptionImages)
    ? Array.from(
        new Set(
          rawRich.descriptionImages
            .map((u) => sanitizeText(u, 800))
            .filter(Boolean)
        )
      )
    : [];
  const legacySingleDescImage = sanitizeText(rawRich?.descriptionImage, 800);
  if (legacySingleDescImage && !sanitizedDescImages.includes(legacySingleDescImage)) {
    sanitizedDescImages.unshift(legacySingleDescImage);
  }

  const richDescription: ProductRichDescription | undefined = rawRich
    ? {
        descriptionImageTitle: sanitizeText(rawRich.descriptionImageTitle, 160),
        descriptionImage: sanitizedDescImages[0] ?? "",
        descriptionImages: sanitizedDescImages,
        useCustomHtml: Boolean(rawRich.useCustomHtml),
        customHtml: rawRich.customHtml
          ? sanitizeRichHtml(rawRich.customHtml, 50000)
          : "",
        ingredientsTitle: sanitizeText(rawRich.ingredientsTitle, 160),
        ingredients: Array.isArray(rawRich.ingredients)
          ? rawRich.ingredients
              .map((row) => ({
                name: sanitizeText(row?.name, 160),
                benefit: sanitizeText(row?.benefit, 320),
              }))
              .filter((row) => row.name || row.benefit)
          : [],
        highlightsTitle: sanitizeText(rawRich.highlightsTitle, 160),
        comparisonTitle: sanitizeText(rawRich.comparisonTitle, 160),
        comparisonLeftHeader: sanitizeText(rawRich.comparisonLeftHeader, 120),
        comparisonRightHeader: sanitizeText(rawRich.comparisonRightHeader, 120),
        comparisonRows: Array.isArray(rawRich.comparisonRows)
          ? rawRich.comparisonRows
              .map((row) => ({
                left: sanitizeText(row?.left, 260),
                right: sanitizeText(row?.right, 260),
              }))
              .filter((row) => row.left || row.right)
          : [],
        howToUseTitle: sanitizeText(rawRich.howToUseTitle, 160),
        cautionNote: sanitizeText(rawRich.cautionNote, 800),
        benefitsTitle: sanitizeText(rawRich.benefitsTitle, 160),
        benefits: sanitizeStringList(rawRich.benefits, 280),
        trustTitle: sanitizeText(rawRich.trustTitle, 160),
        trustPoints: sanitizeStringList(rawRich.trustPoints, 280),
        deliverySupportTitle: sanitizeText(rawRich.deliverySupportTitle, 160),
        deliverySupportPoints: sanitizeStringList(
          rawRich.deliverySupportPoints,
          280
        ),
        sloganTitle: sanitizeText(rawRich.sloganTitle, 120),
        slogan: sanitizeText(rawRich.slogan, 280),
        shippingTabTitle: sanitizeText(rawRich.shippingTabTitle, 160),
        shippingPaymentOptions: sanitizeStringList(
          rawRich.shippingPaymentOptions,
          280
        ),
        shippingTabNote: sanitizeText(rawRich.shippingTabNote, 400),
        returnPolicyPoints: sanitizeStringList(rawRich.returnPolicyPoints, 280),
        returnExcludedPoints: sanitizeStringList(
          rawRich.returnExcludedPoints,
          280
        ),
        returnSteps: sanitizeStringList(rawRich.returnSteps, 280),
      }
    : undefined;

  const sanitizedImages = Array.isArray(input.images)
    ? Array.from(
        new Set(
          input.images
            .map((u) => sanitizeText(u, 500))
            .filter((u) => u.length > 0)
        )
      )
    : [];

  if (sanitizedImages.length === 0 && fallbackImage) {
    sanitizedImages.push(fallbackImage);
  }

  if (
    !name ||
    !subtitle ||
    sanitizedImages.length === 0 ||
    !Array.isArray(input.variants) ||
    input.variants.length === 0
  ) {
    return {
      ok: false,
      error:
        "Title, subtitle, at least one image, and at least one variant are required.",
    };
  }

  const highlights = Array.isArray(input.highlights)
    ? input.highlights
        .map((item) => sanitizeText(item, 240))
        .filter((item) => item.length > 0)
    : undefined;

  const seoKeywords = Array.isArray(input.seoKeywords)
    ? input.seoKeywords
        .map((item) => sanitizeText(item, 60))
        .filter((item) => item.length > 0)
    : undefined;

  const normalizedVariants = input.variants.map((v, idx) => {
    const label = sanitizeText(v.label, 40);
    const id =
      sanitizeText(v.id, 40) ||
      label.toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
      `variant-${idx + 1}`;
    return {
      id,
      label,
      weightText: sanitizeText(v.weightText, 40) || label,
      price: Number(v.price),
      originalPrice: Number(v.originalPrice),
      inStock: Boolean(v.inStock),
    };
  });

  for (const v of normalizedVariants) {
    if (
      !v.id ||
      !v.label ||
      !Number.isFinite(v.price) ||
      v.price <= 0 ||
      !Number.isFinite(v.originalPrice) ||
      v.originalPrice < v.price
    ) {
      return {
        ok: false,
        error:
          "Every variant needs a label, positive sale price, and regular price >= sale price.",
      };
    }
  }

  const product = await updateSingleProduct({
    name,
    subtitle,
    description: description ?? "",
    highlights,
    howToUse: howToUse ?? "",
    richDescription,
    image: sanitizedImages[0],
    images: sanitizedImages,
    seoTitle: seoTitle || undefined,
    seoDescription: seoDescription || undefined,
    seoKeywords,
    variants: normalizedVariants,
    actorEmail,
  });

  updateTag("storefront");
  updateTag("seo");
  revalidateTag("seo", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/manifest.webmanifest");
  revalidatePath("/my-nursshifa-dashboard", "layout");
  return { ok: true, product };
}
