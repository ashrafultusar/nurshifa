"use server";

import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { auth } from "@/auth";
import type { SingleProduct } from "@/data/product";
import { updateSingleProduct } from "@/db/store";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { sanitizeText } from "@/lib/validation";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_BYTES = 5 * 1024 * 1024;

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

    if (rawFiles.length > 8) {
      return {
        ok: false,
        error: "You can upload up to 8 images at once.",
      };
    }

    for (const file of rawFiles) {
      if (!ALLOWED_TYPES.has(file.type)) {
        return {
          ok: false,
          error: "Only JPG, PNG, WEBP, or AVIF images are supported.",
        };
      }
      if (file.size > MAX_BYTES) {
        return {
          ok: false,
          error: `Image "${file.name}" exceeds the 5MB size limit.`,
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

export async function updateProductAction(input: {
  name: string;
  subtitle: string;
  description?: string;
  highlights?: string[];
  howToUse?: string;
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

  const name = sanitizeText(input.name, 160);
  const subtitle = sanitizeText(input.subtitle, 280);
  const description = sanitizeText(input.description, 1500);
  const howToUse = sanitizeText(input.howToUse, 500);
  const fallbackImage = sanitizeText(input.image, 500);
  const seoTitle = sanitizeText(input.seoTitle, 160);
  const seoDescription = sanitizeText(input.seoDescription, 320);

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

  const normalizedVariants = input.variants.map((v) => {
    const label = sanitizeText(v.label, 40);
    const id =
      sanitizeText(v.id, 40) ||
      label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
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
    description: description || undefined,
    highlights,
    howToUse: howToUse || undefined,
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
  revalidatePath("/my-nursshifa-dashboard");
  return { ok: true, product };
}
