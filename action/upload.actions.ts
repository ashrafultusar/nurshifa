"use server";

import { auth } from "@/auth";
import {
  createCloudinaryUploadSignature,
  uploadImageToCloudinary,
} from "@/lib/cloudinary";

const ALLOWED_FOLDERS = new Set([
  "nurshifa/products",
  "nurshifa/description",
  "nurshifa/logo",
]);

const FALLBACK_MAX_BYTES = 50 * 1024 * 1024;

async function requireAdminEmail(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session.user.email ?? "admin";
}

export async function getCloudinaryUploadSignatureAction(
  folder: "nurshifa/products" | "nurshifa/description" | "nurshifa/logo" = "nurshifa/products"
): Promise<{
  ok: boolean;
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
  error?: string;
}> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  try {
    const safeFolder = ALLOWED_FOLDERS.has(folder)
      ? folder
      : "nurshifa/products";
    const signed = createCloudinaryUploadSignature(safeFolder);
    return { ok: true, ...signed };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Cloudinary configuration error.",
    };
  }
}

export async function uploadImageServerFallbackAction(
  formData: FormData
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  try {
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") ?? "nurshifa/products");
    const folder = ALLOWED_FOLDERS.has(rawFolder)
      ? rawFolder
      : "nurshifa/products";

    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "Image file is required." };
    }
    if (file.type && !file.type.startsWith("image/")) {
      return { ok: false, error: "Only image files are supported." };
    }
    if (file.size > FALLBACK_MAX_BYTES) {
      return { ok: false, error: "Image must be 50MB or smaller." };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadImageToCloudinary(buffer, folder);
    return { ok: true, url: uploaded.url };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Image upload to Cloudinary failed.",
    };
  }
}
