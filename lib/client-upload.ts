"use client";

import {
  getCloudinaryUploadSignatureAction,
  uploadImageServerFallbackAction,
} from "@/action/upload.actions";

export type UploadFolder =
  | "nurshifa/products"
  | "nurshifa/description"
  | "nurshifa/logo";

const CLOUDINARY_FREE_RAW_LIMIT_BYTES = 9 * 1024 * 1024; // 9 MB safe threshold for Cloudinary 10MB free-tier cap

/**
 * Optimizes oversized raster images (> 9 MB) on the client via HTML canvas
 * so any huge camera/DSLR image uploads reliably even on Vercel & Cloudinary free tier.
 */
async function optimizeOversizedImage(file: File): Promise<File | Blob> {
  if (
    file.size <= CLOUDINARY_FREE_RAW_LIMIT_BYTES ||
    file.type === "image/svg+xml" ||
    file.type === "image/gif"
  ) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objectUrl;
      });

      const maxDim = 2400;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, width, height);

      const outputMime =
        file.type === "image/png" ? "image/webp" : "image/jpeg";
      for (const quality of [0.88, 0.78, 0.66, 0.54]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), outputMime, quality)
        );
        if (blob && blob.size <= CLOUDINARY_FREE_RAW_LIMIT_BYTES) {
          return blob;
        }
      }
      return file;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

/**
 * Uploads one or more image files directly from the browser to Cloudinary
 * using a short-lived admin-authenticated signature (bypasses Vercel's 4.5MB limit).
 * Falls back to server upload if direct Cloudinary upload is blocked by client network.
 */
export async function uploadImagesDirectToCloudinary(
  files: File[],
  folder: UploadFolder = "nurshifa/products"
): Promise<{ ok: boolean; urls: string[]; error?: string }> {
  if (files.length === 0) {
    return { ok: false, urls: [], error: "No image files selected." };
  }

  const sig = await getCloudinaryUploadSignatureAction(folder);
  if (
    !sig.ok ||
    !sig.cloudName ||
    !sig.apiKey ||
    !sig.timestamp ||
    !sig.signature
  ) {
    return {
      ok: false,
      urls: [],
      error: sig.error ?? "Failed to authorize image upload.",
    };
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`;
  const uploadedUrls: string[] = [];

  for (const rawFile of files) {
    const prepared = await optimizeOversizedImage(rawFile);
    const filename =
      prepared instanceof File
        ? prepared.name
        : prepared.type === "image/webp"
          ? `${rawFile.name}.webp`
          : `${rawFile.name}.jpg`;

    try {
      const formData = new FormData();
      formData.append("file", prepared, filename);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("signature", sig.signature);
      formData.append("folder", sig.folder ?? folder);

      const res = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      const data = (await res.json().catch(() => null)) as {
        secure_url?: string;
        error?: { message?: string };
      } | null;

      if (res.ok && data?.secure_url) {
        uploadedUrls.push(data.secure_url);
        continue;
      }

      // If direct upload returned a Cloudinary error, surface it unless small enough for fallback
      if (prepared.size > 4 * 1024 * 1024) {
        return {
          ok: false,
          urls: uploadedUrls,
          error:
            data?.error?.message ??
            `Upload failed for "${rawFile.name}" (${res.status}).`,
        };
      }
    } catch {
      // Network error reaching Cloudinary directly — try server fallback if under 4MB
      if (prepared.size > 4 * 1024 * 1024) {
        return {
          ok: false,
          urls: uploadedUrls,
          error: `Network error uploading "${rawFile.name}" to Cloudinary.`,
        };
      }
    }

    // Server fallback for small files
    const fallbackFd = new FormData();
    fallbackFd.append("file", prepared, filename);
    fallbackFd.append("folder", folder);
    const fb = await uploadImageServerFallbackAction(fallbackFd);
    if (!fb.ok || !fb.url) {
      return {
        ok: false,
        urls: uploadedUrls,
        error: fb.error ?? `Upload failed for "${rawFile.name}".`,
      };
    }
    uploadedUrls.push(fb.url);
  }

  return { ok: true, urls: uploadedUrls };
}
