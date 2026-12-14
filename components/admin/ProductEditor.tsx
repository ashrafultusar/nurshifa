"use client";

import React, { useState } from "react";
import Image from "next/image";
import { updateProductAction } from "@/action/product.actions";
import { SINGLE_PRODUCT, SingleProduct } from "@/data/product";
import { uploadImagesDirectToCloudinary } from "@/lib/client-upload";
import {
  buildProductImageAlt,
  DEFAULT_IMAGE_BLUR_DATA_URL,
  shouldSkipNextImageOptimization,
} from "@/lib/image-seo";
import {
  buildRichDescriptionPayload,
  RichDescriptionDraft,
  RichDescriptionEditor,
} from "./RichDescriptionEditor";

interface ProductEditorProps {
  product: SingleProduct;
  onProductUpdated: (updated: SingleProduct) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function ProductEditor({
  product,
  onProductUpdated,
  onNotify,
}: ProductEditorProps) {
  const initialImages =
    product.images && product.images.length > 0
      ? product.images
      : [product.image];

  const defaults = SINGLE_PRODUCT.richDescription ?? {};
  const rich = product.richDescription ?? defaults;

  const initialDescImages = Array.from(
    new Set(
      [
        ...(Array.isArray(rich.descriptionImages)
          ? rich.descriptionImages
          : []),
        rich.descriptionImage ?? "",
      ]
        .map((u) => u.trim())
        .filter(Boolean)
    )
  );

  const [name, setName] = useState(product.name);
  const [subtitle, setSubtitle] = useState(product.subtitle);
  const [richDraft, setRichDraft] = useState<RichDescriptionDraft>({
    description: product.description ?? "",
    howToUse: product.howToUse ?? "",
    highlightsText: (product.highlights ?? []).join("\n"),
    descriptionImageTitle:
      rich.descriptionImageTitle ?? defaults.descriptionImageTitle ?? "",
    descriptionImages: initialDescImages,
    useCustomHtml: Boolean(rich.useCustomHtml),
    customHtml: rich.customHtml ?? "",
    ingredientsTitle:
      rich.ingredientsTitle ?? defaults.ingredientsTitle ?? "",
    ingredients: rich.ingredients ?? defaults.ingredients ?? [],
    highlightsTitle: rich.highlightsTitle ?? defaults.highlightsTitle ?? "",
    comparisonTitle: rich.comparisonTitle ?? defaults.comparisonTitle ?? "",
    comparisonLeftHeader:
      rich.comparisonLeftHeader ?? defaults.comparisonLeftHeader ?? "",
    comparisonRightHeader:
      rich.comparisonRightHeader ?? defaults.comparisonRightHeader ?? "",
    comparisonRows: rich.comparisonRows ?? defaults.comparisonRows ?? [],
    howToUseTitle: rich.howToUseTitle ?? defaults.howToUseTitle ?? "",
    cautionNote: rich.cautionNote ?? defaults.cautionNote ?? "",
    benefitsTitle: rich.benefitsTitle ?? defaults.benefitsTitle ?? "",
    benefitsText: (rich.benefits ?? defaults.benefits ?? []).join("\n"),
    trustTitle: rich.trustTitle ?? defaults.trustTitle ?? "",
    trustPointsText: (
      rich.trustPoints ??
      defaults.trustPoints ??
      []
    ).join("\n"),
    deliverySupportTitle:
      rich.deliverySupportTitle ?? defaults.deliverySupportTitle ?? "",
    deliverySupportText: (
      rich.deliverySupportPoints ??
      defaults.deliverySupportPoints ??
      []
    ).join("\n"),
    sloganTitle: rich.sloganTitle ?? defaults.sloganTitle ?? "",
    slogan: rich.slogan ?? defaults.slogan ?? "",
    shippingTabTitle:
      rich.shippingTabTitle ??
      defaults.shippingTabTitle ??
      "ডেলিভারি সময়সূচি (বাংলাদেশ)",
    shippingPaymentText: (
      rich.shippingPaymentOptions ??
      defaults.shippingPaymentOptions ??
      []
    ).join("\n"),
    shippingTabNote: rich.shippingTabNote ?? defaults.shippingTabNote ?? "",
    returnPolicyText: (
      rich.returnPolicyPoints ??
      defaults.returnPolicyPoints ??
      []
    ).join("\n"),
    returnExcludedText: (
      rich.returnExcludedPoints ??
      defaults.returnExcludedPoints ??
      []
    ).join("\n"),
    returnStepsText: (rich.returnSteps ?? defaults.returnSteps ?? []).join(
      "\n"
    ),
  });
  const [images, setImages] = useState<string[]>(initialImages);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [seoTitle, setSeoTitle] = useState(product.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    product.seoDescription ?? ""
  );
  const [seoKeywordsText, setSeoKeywordsText] = useState(
    (product.seoKeywords ?? []).join(", ")
  );
  const [variants, setVariants] = useState(
    product.variants.map((v) => ({
      id: v.id,
      label: v.label,
      weightText: v.weightText,
      price: String(v.price),
      originalPrice: String(v.originalPrice),
      inStock: v.inStock,
    }))
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: "append" | "replaceSingle"
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploadingImage(true);

    try {
      const files = Array.from(fileList);
      const data = await uploadImagesDirectToCloudinary(
        files,
        "nurshifa/products"
      );
      if (!data.ok || data.urls.length === 0) {
        onNotify(data.error ?? "Image upload failed", "error");
        return;
      }

      if (mode === "replaceSingle") {
        setImages([data.urls[0]]);
        onNotify(
          "Single product image uploaded! Click Save Changes to publish."
        );
      } else {
        setImages((prev) => Array.from(new Set([...prev, ...data.urls])));
        onNotify(
          `Uploaded ${data.urls.length} image${data.urls.length > 1 ? "s" : ""} to Cloudinary! Click Save Changes to publish.`
        );
      }
    } catch {
      onNotify("Network error during Cloudinary upload", "error");
    } finally {
      e.target.value = "";
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (images.includes(trimmed)) {
      onNotify("This image URL is already in the gallery.", "error");
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setNewImageUrl("");
  };

  const handleSetPrimary = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const chosen = prev[idx];
      return [chosen, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleMoveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleRemoveImage = (idx: number) => {
    if (images.length <= 1) {
      onNotify("At least one product image is required.", "error");
      return;
    }
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `pack-${Date.now().toString().slice(-4)}`,
        label: "250gm",
        weightText: "250gm",
        price: "550",
        originalPrice: "700",
        inStock: true,
      },
    ]);
  };

  const handleRemoveVariant = (idx: number) => {
    if (variants.length <= 1) {
      onNotify("At least one product variant is required.", "error");
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    const splitLines = (text: string) =>
      text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

    try {
      const data = await updateProductAction({
        name: name.trim(),
        subtitle: subtitle.trim(),
        description: richDraft.description.trim(),
        howToUse: richDraft.howToUse.trim(),
        highlights: splitLines(richDraft.highlightsText),
        richDescription: buildRichDescriptionPayload(richDraft),
        image: images[0],
        images,
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
        seoKeywords: seoKeywordsText
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        variants: variants.map((v) => ({
          id: v.id.trim(),
          label: v.label.trim(),
          weightText: v.weightText.trim() || v.label.trim(),
          price: Number(v.price),
          originalPrice: Number(v.originalPrice),
          inStock: v.inStock,
        })),
      });
      if (!data.ok || !data.product) {
        onNotify(data.error ?? "Failed to update product", "error");
        return;
      }
      onProductUpdated(data.product);
      onNotify("Product, gallery images, SEO & variants saved to MongoDB!");
    } catch {
      onNotify("Network error while saving product", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 rounded-xl border border-[#dfe3e8] bg-white p-6"
    >
      <div className="flex flex-col gap-4 border-b border-[#f4f6f8] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
            <Image
              src={images[0] || product.image}
              alt={buildProductImageAlt(name || product.name, 0, images.length)}
              fill
              loading="eager"
              decoding="async"
              quality={75}
              sizes="64px"
              unoptimized={shouldSkipNextImageOptimization(
                images[0] || product.image
              )}
              className="object-contain p-0.5"
            />
          </div>
          <div>
            <span className="inline-flex rounded-full bg-[#00ab551f] px-3 py-0.5 text-[12.5px] font-bold text-[#007b55]">
              Single Storefront Product • {images.length}{" "}
              {images.length === 1 ? "Image" : "Images (Gallery)"}
            </span>
            <h2 className="mt-1 text-[19px] font-bold text-[#212b36]">
              Product, Cloudinary Gallery &amp; SEO Manager
            </h2>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-10.5 cursor-pointer rounded-lg bg-[#159758] px-5 text-[14.5px] font-bold text-white transition-colors hover:bg-[#007b55] disabled:opacity-60"
        >
          {saving ? "Saving to DB..." : "Save Changes"}
        </button>
      </div>

      {/* Product Images (Single or Multiple) */}
      <div className="space-y-4 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[#212b36]">
              Product Images ({images.length})
            </h3>
            <p className="text-[13px] text-[#637381]">
              Upload 1 image for a clean single photo, or multiple images for a storefront gallery slider. Recommended: 1080×1080 px (1:1 Square, PNG/JPG/WEBP).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#159758] bg-[#00ab551f] px-4 text-[13.5px] font-bold text-[#007b55] hover:bg-[#00ab5529]">
              <span>
                {uploadingImage
                  ? "Uploading..."
                  : "+ Upload Multiple / Add Image"}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                disabled={uploadingImage}
                onChange={(e) => handleImageUpload(e, "append")}
                className="hidden"
              />
            </label>

            <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-[#dfe3e8] bg-white px-3.5 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8]">
              <span>Replace with Single</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingImage}
                onChange={(e) => handleImageUpload(e, "replaceSingle")}
                className="hidden"
              />
            </label>

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setImages([images[0]])}
                className="h-9 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 px-3 text-[12px] font-semibold text-amber-800 hover:bg-amber-100"
              >
                Use Single Only
              </button>
            )}
          </div>
        </div>

        {/* Add Image URL manually */}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Or paste an image URL (/images/... or https://res.cloudinary.com/...)"
            className="h-9 flex-1 rounded-lg border border-[#dfe3e8] bg-white px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="h-9 shrink-0 cursor-pointer rounded-lg border border-[#dfe3e8] bg-white px-4 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8]"
          >
            + Add URL
          </button>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((imgUrl, idx) => (
            <div
              key={`${imgUrl}-${idx}`}
              className={`group overflow-hidden rounded-xl border bg-white p-2 ${
                idx === 0 ? "border-[#159758] ring-2 ring-[#159758]/15" : "border-[#dfe3e8]"
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[#f4f6f8] bg-white">
                <Image
                  src={imgUrl}
                  alt={buildProductImageAlt(
                    name || product.name,
                    idx,
                    images.length
                  )}
                  fill
                  loading={idx === 0 ? "eager" : "lazy"}
                  decoding="async"
                  quality={75}
                  placeholder="blur"
                  blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
                  sizes="(max-width: 640px) 45vw, 180px"
                  unoptimized={shouldSkipNextImageOptimization(imgUrl)}
                  className="object-contain p-1"
                />
                {idx === 0 && (
                  <span className="absolute top-1.5 left-1.5 rounded-md bg-[#159758] px-2 py-0.5 text-[10px] font-bold text-white shadow">
                    Primary
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveImage(idx, -1)}
                    aria-label="Move left"
                    className="h-7 w-7 cursor-pointer rounded border border-[#dfe3e8] text-[12px] font-bold text-[#212b36] hover:bg-[#f4f6f8] disabled:opacity-40"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => handleMoveImage(idx, 1)}
                    aria-label="Move right"
                    className="h-7 w-7 cursor-pointer rounded border border-[#dfe3e8] text-[12px] font-bold text-[#212b36] hover:bg-[#f4f6f8] disabled:opacity-40"
                  >
                    →
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(idx)}
                      className="h-7 cursor-pointer rounded bg-[#00ab551f] px-2 text-[10px] font-bold text-[#007b55] hover:bg-[#00ab5529]"
                    >
                      Primary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label="Remove image"
                    className="h-7 w-7 cursor-pointer rounded bg-rose-50 text-[12px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Core Copy */}
      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-[14.5px] font-semibold text-[#212b36]">
            Product Title
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[15px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14.5px] font-semibold text-[#212b36]">
            Tagline / Subtitle
          </label>
          <textarea
            rows={2}
            required
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#dfe3e8] p-3 text-[15px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[14.5px] font-semibold text-[#212b36]">
            Product Intro Description (Shown at top of বিস্তারিত tab)
          </label>
          <textarea
            rows={3}
            value={richDraft.description}
            onChange={(e) =>
              setRichDraft((prev) => ({ ...prev, description: e.target.value }))
            }
            className="mt-1.5 w-full rounded-lg border border-[#dfe3e8] p-3 text-[15px] text-[#212b36] focus:border-[#159758] focus:outline-none"
          />
        </div>
      </div>

      {/* Modular Rich Description & Multi-Image Upload System */}
      <RichDescriptionEditor
        productName={name}
        draft={richDraft}
        onChange={(patch) =>
          setRichDraft((prev) => ({ ...prev, ...patch }))
        }
        onNotify={onNotify}
      />

      {/* Dynamic Variants */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-bold text-[#212b36]">
            Size Variants &amp; Pricing ({variants.length})
          </h3>
          <button
            type="button"
            onClick={handleAddVariant}
            className="cursor-pointer rounded-lg border border-[#159758] px-3.5 py-2 text-[13.5px] font-bold text-[#159758] hover:bg-[#00ab551f]"
          >
            + Add Variant
          </button>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
          {variants.map((variant, idx) => (
            <div
              key={variant.id}
              className="rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  required
                  value={variant.label}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = {
                      ...next[idx],
                      label: e.target.value,
                      weightText: e.target.value,
                    };
                    setVariants(next);
                  }}
                  placeholder="Variant Label (e.g. 450gm)"
                  className="h-8 w-36 rounded-md border border-[#dfe3e8] bg-white px-2.5 text-[13px] font-bold text-[#212b36]"
                />
                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-[#212b36]">
                    <input
                      type="checkbox"
                      checked={variant.inStock}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx] = { ...next[idx], inStock: e.target.checked };
                        setVariants(next);
                      }}
                      className="h-4 w-4 accent-[#159758]"
                    />
                    In Stock
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(idx)}
                    className="cursor-pointer text-[12px] font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#637381]">
                    Sale Price (৳)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={variant.price}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...next[idx], price: e.target.value };
                      setVariants(next);
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[13px] font-semibold text-[#159758] focus:border-[#159758] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#637381]">
                    Regular Price (৳)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={variant.originalPrice}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = {
                        ...next[idx],
                        originalPrice: e.target.value,
                      };
                      setVariants(next);
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dynamic SEO Settings */}
      <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4">
        <h3 className="text-[16px] font-bold text-[#212b36]">
          Search Engine Optimization (Dynamic Meta &amp; JSON-LD)
        </h3>
        <div>
          <label className="block text-[13.5px] font-semibold text-[#637381]">
            SEO Meta Title
          </label>
          <input
            type="text"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[14.5px] text-[#212b36]"
          />
        </div>
        <div>
          <label className="block text-[13.5px] font-semibold text-[#637381]">
            SEO Meta Description
          </label>
          <textarea
            rows={2}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#dfe3e8] bg-white p-2.5 text-[14.5px] text-[#212b36]"
          />
        </div>
        <div>
          <label className="block text-[13.5px] font-semibold text-[#637381]">
            SEO Keywords (Comma separated)
          </label>
          <input
            type="text"
            value={seoKeywordsText}
            onChange={(e) => setSeoKeywordsText(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dfe3e8] bg-white px-3 text-[14.5px] text-[#212b36]"
          />
        </div>
      </div>
    </form>
  );
}
