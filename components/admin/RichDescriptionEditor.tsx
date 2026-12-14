"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ProductComparisonRow,
  ProductIngredientRow,
  ProductRichDescription,
} from "@/data/product";
import { ProductDescriptionCard } from "@/components/user/ProductDescriptionCard";
import { uploadImagesDirectToCloudinary } from "@/lib/client-upload";
import {
  buildDescriptionImageAlt,
  DEFAULT_IMAGE_BLUR_DATA_URL,
  shouldSkipNextImageOptimization,
} from "@/lib/image-seo";
import { buildRichHtmlFromStructured } from "@/lib/rich-description";
import { sanitizeRichHtml } from "@/lib/sanitize-html";

export interface RichDescriptionDraft {
  description: string;
  howToUse: string;
  highlightsText: string;
  descriptionImageTitle: string;
  descriptionImages: string[];
  useCustomHtml: boolean;
  customHtml: string;
  ingredientsTitle: string;
  ingredients: ProductIngredientRow[];
  highlightsTitle: string;
  comparisonTitle: string;
  comparisonLeftHeader: string;
  comparisonRightHeader: string;
  comparisonRows: ProductComparisonRow[];
  howToUseTitle: string;
  cautionNote: string;
  benefitsTitle: string;
  benefitsText: string;
  trustTitle: string;
  trustPointsText: string;
  deliverySupportTitle: string;
  deliverySupportText: string;
  sloganTitle: string;
  slogan: string;
  shippingTabTitle: string;
  shippingPaymentText: string;
  shippingTabNote: string;
  returnPolicyText: string;
  returnExcludedText: string;
  returnStepsText: string;
}

interface RichDescriptionEditorProps {
  productName: string;
  draft: RichDescriptionDraft;
  onChange: (patch: Partial<RichDescriptionDraft>) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function buildRichDescriptionPayload(
  draft: RichDescriptionDraft
): ProductRichDescription {
  const cleanImages = Array.from(
    new Set(draft.descriptionImages.map((u) => u.trim()).filter(Boolean))
  );
  return {
    descriptionImageTitle: draft.descriptionImageTitle.trim(),
    descriptionImage: cleanImages[0] ?? "",
    descriptionImages: cleanImages,
    useCustomHtml: draft.useCustomHtml,
    customHtml: draft.customHtml.trim()
      ? sanitizeRichHtml(draft.customHtml, 50000)
      : "",
    ingredientsTitle: draft.ingredientsTitle.trim(),
    ingredients: draft.ingredients
      .map((r) => ({ name: r.name.trim(), benefit: r.benefit.trim() }))
      .filter((r) => r.name || r.benefit),
    highlightsTitle: draft.highlightsTitle.trim(),
    comparisonTitle: draft.comparisonTitle.trim(),
    comparisonLeftHeader: draft.comparisonLeftHeader.trim(),
    comparisonRightHeader: draft.comparisonRightHeader.trim(),
    comparisonRows: draft.comparisonRows
      .map((r) => ({ left: r.left.trim(), right: r.right.trim() }))
      .filter((r) => r.left || r.right),
    howToUseTitle: draft.howToUseTitle.trim(),
    cautionNote: draft.cautionNote.trim(),
    benefitsTitle: draft.benefitsTitle.trim(),
    benefits: splitLines(draft.benefitsText),
    trustTitle: draft.trustTitle.trim(),
    trustPoints: splitLines(draft.trustPointsText),
    deliverySupportTitle: draft.deliverySupportTitle.trim(),
    deliverySupportPoints: splitLines(draft.deliverySupportText),
    sloganTitle: draft.sloganTitle.trim(),
    slogan: draft.slogan.trim(),
    shippingTabTitle: draft.shippingTabTitle.trim(),
    shippingPaymentOptions: splitLines(draft.shippingPaymentText),
    shippingTabNote: draft.shippingTabNote.trim(),
    returnPolicyPoints: splitLines(draft.returnPolicyText),
    returnExcludedPoints: splitLines(draft.returnExcludedText),
    returnSteps: splitLines(draft.returnStepsText),
  };
}

export function RichDescriptionEditor({
  productName,
  draft,
  onChange,
  onNotify,
}: RichDescriptionEditorProps) {
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [htmlViewMode, setHtmlViewMode] = useState<"visual" | "source">(
    "visual"
  );
  const [newDescImageUrl, setNewDescImageUrl] = useState("");
  const [uploadingDescImages, setUploadingDescImages] = useState(false);
  const [uploadingInlineImg, setUploadingInlineImg] = useState(false);

  const visualEditorRef = useRef<HTMLDivElement | null>(null);

  const shortProductTitle = productName
    ? productName.split("-")[0]?.split("(")[0]?.trim() || productName
    : "Primal Gold";

  // Sync visual editor DOM whenever entering custom HTML visual mode
  useEffect(() => {
    if (
      draft.useCustomHtml &&
      htmlViewMode === "visual" &&
      visualEditorRef.current
    ) {
      if (visualEditorRef.current.innerHTML !== draft.customHtml) {
        visualEditorRef.current.innerHTML = draft.customHtml || "<p></p>";
      }
    }
  }, [draft.useCustomHtml, htmlViewMode, draft.customHtml]);

  const handleMultiDescImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploadingDescImages(true);

    try {
      const res = await uploadImagesDirectToCloudinary(
        Array.from(fileList),
        "nurshifa/description"
      );
      if (!res.ok || res.urls.length === 0) {
        onNotify(res.error ?? "Description image upload failed", "error");
        return;
      }
      onChange({
        descriptionImages: Array.from(
          new Set([...draft.descriptionImages, ...res.urls])
        ),
      });
      onNotify(
        `Uploaded ${res.urls.length} description image${res.urls.length > 1 ? "s" : ""} to Cloudinary! Click Save Changes to publish.`
      );
    } catch {
      onNotify("Network error while uploading description image", "error");
    } finally {
      e.target.value = "";
      setUploadingDescImages(false);
    }
  };

  const handleAddDescImageUrl = () => {
    const trimmed = newDescImageUrl.trim();
    if (!trimmed) return;
    if (draft.descriptionImages.includes(trimmed)) {
      onNotify("This image URL is already added.", "error");
      return;
    }
    onChange({
      descriptionImages: [...draft.descriptionImages, trimmed],
    });
    setNewDescImageUrl("");
  };

  const handleMoveDescImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.descriptionImages.length) return;
    const next = [...draft.descriptionImages];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChange({ descriptionImages: next });
  };

  const generateHtmlFromStructured = () => {
    const built = buildRichHtmlFromStructured({
      shortProductTitle,
      description: draft.description,
      highlights: splitLines(draft.highlightsText),
      howToUse: draft.howToUse,
      rich: buildRichDescriptionPayload(draft),
      hotlineDisplay: "09613-821489",
      hotlineHref: "tel:09613821489",
      supportEmail: "corporate@nurshifa.com",
    });
    return built;
  };

  const handleSwitchMode = (useCustom: boolean) => {
    if (useCustom && !draft.customHtml.trim()) {
      const built = generateHtmlFromStructured();
      onChange({ useCustomHtml: true, customHtml: built });
      if (visualEditorRef.current) {
        visualEditorRef.current.innerHTML = built;
      }
    } else {
      onChange({ useCustomHtml: useCustom });
    }
  };

  const syncVisualEditorToState = () => {
    if (!visualEditorRef.current) return;
    onChange({ customHtml: visualEditorRef.current.innerHTML });
  };

  const execVisualCommand = (cmd: string, value?: string) => {
    if (!visualEditorRef.current) return;
    visualEditorRef.current.focus();
    document.execCommand(cmd, false, value);
    syncVisualEditorToState();
  };

  const insertHtmlSnippet = (snippet: string) => {
    if (htmlViewMode === "source") {
      onChange({
        customHtml: `${draft.customHtml}${draft.customHtml.endsWith("\n") || !draft.customHtml ? "" : "\n"}${snippet}`,
      });
      return;
    }
    if (!visualEditorRef.current) return;
    visualEditorRef.current.focus();
    const ok = document.execCommand("insertHTML", false, snippet);
    if (!ok) {
      visualEditorRef.current.innerHTML += snippet;
    }
    syncVisualEditorToState();
  };

  const handleInlineImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploadingInlineImg(true);
    try {
      const res = await uploadImagesDirectToCloudinary(
        Array.from(fileList),
        "nurshifa/description"
      );
      if (!res.ok || res.urls.length === 0) {
        onNotify(res.error ?? "Inline image upload failed", "error");
        return;
      }
      const htmlImgs = res.urls
        .map(
          (url, idx) =>
            `<img class="max-w-full h-auto rounded-md my-2" src="${url}" alt="${shortProductTitle} — বিস্তারিত ছবি ${idx + 1}" loading="lazy" decoding="async" />`
        )
        .join("<p></p>");
      insertHtmlSnippet(htmlImgs);
      onNotify("Image uploaded & inserted into description! Click Save Changes.");
    } catch {
      onNotify("Network error while uploading inline image", "error");
    } finally {
      e.target.value = "";
      setUploadingInlineImg(false);
    }
  };

  const previewPayload = buildRichDescriptionPayload(draft);

  return (
    <div className="space-y-5 rounded-xl border border-[#dfe3e8] bg-[#f9fafb] p-4 sm:p-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col gap-3 border-b border-[#dfe3e8] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-[16px] font-bold text-[#212b36]">
            Product Description &amp; Upload System (বিস্তারিত • ডেলিভারি • রিটার্ন)
          </h3>
          <p className="text-[13px] text-[#637381]">
            Reference-exact 3-tab description with multi-image Cloudinary upload (any size supported).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#dfe3e8] bg-white p-0.5">
            <button
              type="button"
              onClick={() => handleSwitchMode(false)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors ${
                !draft.useCustomHtml
                  ? "bg-[#159758] text-white"
                  : "text-[#637381] hover:text-[#212b36]"
              }`}
            >
              Structured Sections
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode(true)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors ${
                draft.useCustomHtml
                  ? "bg-[#159758] text-white"
                  : "text-[#637381] hover:text-[#212b36]"
              }`}
            >
              Rich Text + Inline Upload
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLivePreview((prev) => !prev)}
            className="h-8.5 cursor-pointer rounded-lg border border-[#2563eb] bg-blue-50 px-3 text-[12px] font-bold text-[#2563eb] hover:bg-blue-100"
          >
            {showLivePreview ? "Hide Storefront Preview" : "Live Storefront Preview"}
          </button>
        </div>
      </div>

      {/* Live Preview Panel */}
      {showLivePreview && (
        <div className="rounded-xl border border-blue-200 bg-[#f1f9f3] p-4">
          <p className="mb-2 text-[12px] font-bold tracking-wide text-[#007b55] uppercase">
            Live Storefront Preview (All 3 Tabs)
          </p>
          <ProductDescriptionCard
            productName={productName}
            description={draft.description}
            highlights={splitLines(draft.highlightsText)}
            howToUse={draft.howToUse}
            richDescription={previewPayload}
            className="rounded-xl border border-[#dfe3e8] bg-white p-4 shadow-sm sm:p-6"
          />
        </div>
      )}

      {/* Mode A: Rich Visual / HTML Editor (বিস্তারিত Tab Freeform) */}
      {draft.useCustomHtml ? (
        <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4f6f8] pb-3">
            <div>
              <h4 className="text-[14.5px] font-bold text-[#212b36]">
                Rich Visual Editor — বিস্তারিত Tab
              </h4>
              <p className="text-[12px] text-[#637381]">
                Format text, add tables, yellow highlights, and upload images anywhere inside বিস্তারিত.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const built = generateHtmlFromStructured();
                  onChange({ customHtml: built });
                  if (visualEditorRef.current) {
                    visualEditorRef.current.innerHTML = built;
                  }
                  onNotify("Imported template content from Structured Sections!");
                }}
                className="h-8 cursor-pointer rounded-md border border-[#dfe3e8] bg-[#f9fafb] px-2.5 text-[11.5px] font-semibold text-[#212b36] hover:bg-[#f4f6f8]"
              >
                Import Structured Template
              </button>
              <div className="inline-flex rounded-md border border-[#dfe3e8] bg-[#f9fafb] p-0.5">
                <button
                  type="button"
                  onClick={() => setHtmlViewMode("visual")}
                  className={`cursor-pointer rounded px-2.5 py-1 text-[11.5px] font-semibold ${
                    htmlViewMode === "visual"
                      ? "bg-white text-[#212b36] shadow-xs"
                      : "text-[#637381]"
                  }`}
                >
                  Visual
                </button>
                <button
                  type="button"
                  onClick={() => setHtmlViewMode("source")}
                  className={`cursor-pointer rounded px-2.5 py-1 text-[11.5px] font-semibold ${
                    htmlViewMode === "source"
                      ? "bg-white text-[#212b36] shadow-xs"
                      : "text-[#637381]"
                  }`}
                >
                  HTML
                </button>
              </div>
            </div>
          </div>

          {/* Formatting Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#dfe3e8] bg-[#f9fafb] p-2">
            {htmlViewMode === "visual" && (
              <>
                <button
                  type="button"
                  onClick={() => execVisualCommand("formatBlock", "<h3>")}
                  className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-bold text-[#212b36] hover:bg-[#f4f6f8]"
                >
                  H3
                </button>
                <button
                  type="button"
                  onClick={() => execVisualCommand("formatBlock", "<p>")}
                  className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-medium text-[#212b36] hover:bg-[#f4f6f8]"
                >
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => execVisualCommand("bold")}
                  className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-bold text-[#212b36] hover:bg-[#f4f6f8]"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => execVisualCommand("italic")}
                  className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] italic text-[#212b36] hover:bg-[#f4f6f8]"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => execVisualCommand("insertUnorderedList")}
                  className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-medium text-[#212b36] hover:bg-[#f4f6f8]"
                >
                  • List
                </button>
                <button
                  type="button"
                  onClick={() => execVisualCommand("insertOrderedList")}
                  className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-medium text-[#212b36] hover:bg-[#f4f6f8]"
                >
                  1. List
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() =>
                insertHtmlSnippet(
                  `<mark>গুরুত্বপূর্ণ সতর্কতা বা নোট এখানে লিখুন</mark>`
                )
              }
              className="h-8 cursor-pointer rounded border border-yellow-300 bg-[#fef08a] px-2.5 text-[12px] font-semibold text-[#212b36] hover:bg-yellow-300"
            >
              Highlight
            </button>

            <button
              type="button"
              onClick={() => insertHtmlSnippet("<hr />")}
              className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-medium text-[#212b36] hover:bg-[#f4f6f8]"
            >
              Divider
            </button>

            <button
              type="button"
              onClick={() =>
                insertHtmlSnippet(
                  `<table><thead><tr><th>উপাদান</th><th>উপকারিতা</th></tr></thead><tbody><tr><td><strong>উপাদান ১</strong></td><td>উপকারিতা ১</td></tr></tbody></table><p></p>`
                )
              }
              className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-medium text-[#212b36] hover:bg-[#f4f6f8]"
            >
              + 2-Col Table
            </button>

            <button
              type="button"
              onClick={() => {
                const url = window.prompt("Enter link URL (https:// or tel:)", "https://");
                if (!url) return;
                if (htmlViewMode === "visual") {
                  execVisualCommand("createLink", url);
                } else {
                  insertHtmlSnippet(`<a href="${url}">${url}</a>`);
                }
              }}
              className="h-8 cursor-pointer rounded border border-[#dfe3e8] bg-white px-2.5 text-[12px] font-medium text-[#2563eb] hover:bg-[#f4f6f8]"
            >
              Link
            </button>

            <label className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#159758] bg-[#00ab551f] px-3 text-[12px] font-bold text-[#007b55] hover:bg-[#00ab5529]">
              <span>
                {uploadingInlineImg ? "Uploading..." : "+ Upload Image"}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                disabled={uploadingInlineImg}
                onChange={handleInlineImageUpload}
                className="hidden"
              />
            </label>
          </div>

          {htmlViewMode === "visual" ? (
            <div
              ref={visualEditorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={syncVisualEditorToState}
              className="rich-description-prose min-h-[340px] max-h-[600px] overflow-y-auto rounded-lg border border-[#dfe3e8] bg-white p-4 focus:border-[#159758] focus:outline-none"
            />
          ) : (
            <textarea
              rows={16}
              value={draft.customHtml}
              onChange={(e) => onChange({ customHtml: e.target.value })}
              className="w-full rounded-lg border border-[#dfe3e8] bg-[#fcfcfd] p-3 font-mono text-[12.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
            />
          )}
        </div>
      ) : (
        /* Mode B: Structured Builder (Exact Screenshot Sections) */
        <>
          {/* Description Images / Lab Test Certificate Upload System (Multiple Supported) */}
          <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="text-[14.5px] font-bold text-[#212b36]">
                  Description Images / Lab Test Certificate ({draft.descriptionImages.length})
                </h4>
                <p className="text-[12.5px] text-[#637381]">
                  Shown under &ldquo;ল্যাব টেস্ট রিপোর্ট ও সার্টিফিকেট:-&rdquo; at the top of বিস্তারিত tab. Supports multiple images of any size.
                </p>
              </div>
              <label className="inline-flex h-9.5 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#159758] bg-[#00ab551f] px-4 text-[13px] font-bold text-[#007b55] hover:bg-[#00ab5529]">
                <span>
                  {uploadingDescImages
                    ? "Uploading to Cloudinary..."
                    : "+ Upload Description Image(s)"}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  disabled={uploadingDescImages}
                  onChange={handleMultiDescImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#637381]">
                  Image Section Heading
                </label>
                <input
                  type="text"
                  value={draft.descriptionImageTitle}
                  onChange={(e) =>
                    onChange({ descriptionImageTitle: e.target.value })
                  }
                  placeholder="ল্যাব টেস্ট রিপোর্ট ও সার্টিফিকেট:-"
                  className="mt-1 h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#637381]">
                  Or Paste Image URL
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={newDescImageUrl}
                    onChange={(e) => setNewDescImageUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/..."
                    className="h-9.5 flex-1 rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36] focus:border-[#159758] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddDescImageUrl}
                    className="h-9.5 shrink-0 cursor-pointer rounded-lg border border-[#dfe3e8] bg-[#f9fafb] px-3 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8]"
                  >
                    + Add URL
                  </button>
                </div>
              </div>
            </div>

            {draft.descriptionImages.length > 0 && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2 md:grid-cols-3">
                {draft.descriptionImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="overflow-hidden rounded-lg border border-[#dfe3e8] bg-[#f9fafb] p-2"
                  >
                    <div className="relative h-36 w-full overflow-hidden rounded bg-white">
                      <Image
                        src={imgUrl}
                        alt={buildDescriptionImageAlt(
                          draft.descriptionImageTitle,
                          productName,
                          idx
                        )}
                        fill
                        loading="lazy"
                        decoding="async"
                        quality={75}
                        placeholder="blur"
                        blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
                        sizes="(max-width: 640px) 100vw, 320px"
                        unoptimized={shouldSkipNextImageOptimization(imgUrl)}
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveDescImage(idx, -1)}
                          className="h-7 w-7 cursor-pointer rounded border border-[#dfe3e8] bg-white text-[12px] font-bold text-[#212b36] disabled:opacity-40"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.descriptionImages.length - 1}
                          onClick={() => handleMoveDescImage(idx, 1)}
                          className="h-7 w-7 cursor-pointer rounded border border-[#dfe3e8] bg-white text-[12px] font-bold text-[#212b36] disabled:opacity-40"
                        >
                          →
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            descriptionImages: draft.descriptionImages.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="h-7 cursor-pointer rounded bg-rose-50 px-2.5 text-[11.5px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ingredients Table */}
          <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-[220px] flex-1">
                <label className="block text-[12px] font-semibold text-[#637381]">
                  Ingredients Table Heading
                </label>
                <input
                  type="text"
                  value={draft.ingredientsTitle}
                  onChange={(e) =>
                    onChange({ ingredientsTitle: e.target.value })
                  }
                  className="mt-1 h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36] focus:border-[#159758] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ingredients: [
                      ...draft.ingredients,
                      { name: "", benefit: "" },
                    ],
                  })
                }
                className="mt-5 h-9.5 cursor-pointer rounded-lg border border-[#159758] px-3 text-[12.5px] font-bold text-[#159758] hover:bg-[#00ab551f]"
              >
                + Add Ingredient
              </button>
            </div>

            <div className="space-y-2">
              {draft.ingredients.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
                >
                  <input
                    type="text"
                    value={row.name}
                    placeholder="উপাদান (e.g. খাঁটি মধু)"
                    onChange={(e) => {
                      const next = [...draft.ingredients];
                      next[idx] = { ...next[idx], name: e.target.value };
                      onChange({ ingredients: next });
                    }}
                    className="h-9 rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36]"
                  />
                  <input
                    type="text"
                    value={row.benefit}
                    placeholder="উপকারিতা"
                    onChange={(e) => {
                      const next = [...draft.ingredients];
                      next[idx] = { ...next[idx], benefit: e.target.value };
                      onChange({ ingredients: next });
                    }}
                    className="h-9 rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ingredients: draft.ingredients.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="h-9 cursor-pointer rounded-lg bg-rose-50 px-3 text-[12px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Highlights & How To Use */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
              <label className="block text-[12px] font-semibold text-[#637381]">
                Highlights Heading
              </label>
              <input
                type="text"
                value={draft.highlightsTitle}
                onChange={(e) => onChange({ highlightsTitle: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
              />
              <label className="block text-[13px] font-semibold text-[#212b36]">
                Product Highlights (One bullet per line)
              </label>
              <textarea
                rows={5}
                value={draft.highlightsText}
                onChange={(e) => onChange({ highlightsText: e.target.value })}
                className="w-full rounded-lg border border-[#dfe3e8] p-3 text-[13.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
              <label className="block text-[12px] font-semibold text-[#637381]">
                How to Use Heading
              </label>
              <input
                type="text"
                value={draft.howToUseTitle}
                onChange={(e) => onChange({ howToUseTitle: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
              />
              <label className="block text-[13px] font-semibold text-[#212b36]">
                How to Use Steps (One step per line)
              </label>
              <textarea
                rows={3}
                value={draft.howToUse}
                onChange={(e) => onChange({ howToUse: e.target.value })}
                className="w-full rounded-lg border border-[#dfe3e8] p-3 text-[13.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
              />
              <label className="block text-[12px] font-semibold text-[#637381]">
                ❗ Caution Note (Yellow Highlighted Warning)
              </label>
              <input
                type="text"
                value={draft.cautionNote}
                onChange={(e) => onChange({ cautionNote: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36]"
              />
            </div>
          </div>

          {/* Comparison Table */}
          <div className="space-y-3 rounded-xl border border-[#dfe3e8] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-[220px] flex-1">
                <label className="block text-[12px] font-semibold text-[#637381]">
                  Comparison Table Heading
                </label>
                <input
                  type="text"
                  value={draft.comparisonTitle}
                  onChange={(e) =>
                    onChange({ comparisonTitle: e.target.value })
                  }
                  className="mt-1 h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    comparisonRows: [
                      ...draft.comparisonRows,
                      { left: "", right: "" },
                    ],
                  })
                }
                className="mt-5 h-9.5 cursor-pointer rounded-lg border border-[#159758] px-3 text-[12.5px] font-bold text-[#159758] hover:bg-[#00ab551f]"
              >
                + Add Comparison Row
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={draft.comparisonLeftHeader}
                onChange={(e) =>
                  onChange({ comparisonLeftHeader: e.target.value })
                }
                placeholder="Left Column Header (e.g. ⚠️ সাধারণ মিক্স)"
                className="h-9 rounded-lg border border-[#dfe3e8] bg-[#f4f6f8] px-3 text-center text-[13px] font-semibold text-[#212b36]"
              />
              <input
                type="text"
                value={draft.comparisonRightHeader}
                onChange={(e) =>
                  onChange({ comparisonRightHeader: e.target.value })
                }
                placeholder="Right Column Header (e.g. 🌿 Primal Gold)"
                className="h-9 rounded-lg border border-[#dfe3e8] bg-[#f4f6f8] px-3 text-center text-[13px] font-semibold text-[#212b36]"
              />
            </div>

            <div className="space-y-2">
              {draft.comparisonRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <input
                    type="text"
                    value={row.left}
                    placeholder="Other / Ordinary"
                    onChange={(e) => {
                      const next = [...draft.comparisonRows];
                      next[idx] = { ...next[idx], left: e.target.value };
                      onChange({ comparisonRows: next });
                    }}
                    className="h-9 rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36]"
                  />
                  <input
                    type="text"
                    value={row.right}
                    placeholder="Your Product Advantage"
                    onChange={(e) => {
                      const next = [...draft.comparisonRows];
                      next[idx] = { ...next[idx], right: e.target.value };
                      onChange({ comparisonRows: next });
                    }}
                    className="h-9 rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        comparisonRows: draft.comparisonRows.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="h-9 cursor-pointer rounded-lg bg-rose-50 px-3 text-[12px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Benefits & Trust Points */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
              <label className="block text-[12px] font-semibold text-[#637381]">
                Benefits Heading
              </label>
              <input
                type="text"
                value={draft.benefitsTitle}
                onChange={(e) => onChange({ benefitsTitle: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
              />
              <label className="block text-[13px] font-semibold text-[#212b36]">
                Effective Benefits (One per line)
              </label>
              <textarea
                rows={5}
                value={draft.benefitsText}
                onChange={(e) => onChange({ benefitsText: e.target.value })}
                className="w-full rounded-lg border border-[#dfe3e8] p-3 text-[13.5px] text-[#212b36]"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
              <label className="block text-[12px] font-semibold text-[#637381]">
                Trust &amp; Reviews Heading
              </label>
              <input
                type="text"
                value={draft.trustTitle}
                onChange={(e) => onChange({ trustTitle: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
              />
              <label className="block text-[13px] font-semibold text-[#212b36]">
                Trust / Social Proof Points (One per line)
              </label>
              <textarea
                rows={5}
                value={draft.trustPointsText}
                onChange={(e) => onChange({ trustPointsText: e.target.value })}
                className="w-full rounded-lg border border-[#dfe3e8] p-3 text-[13.5px] text-[#212b36]"
              />
            </div>
          </div>

          {/* Delivery & Support + Slogan */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
              <label className="block text-[12px] font-semibold text-[#637381]">
                Delivery &amp; Support Heading (Hotline &amp; Email auto-linked from Site Profile)
              </label>
              <input
                type="text"
                value={draft.deliverySupportTitle}
                onChange={(e) =>
                  onChange({ deliverySupportTitle: e.target.value })
                }
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
              />
              <textarea
                rows={3}
                value={draft.deliverySupportText}
                onChange={(e) =>
                  onChange({ deliverySupportText: e.target.value })
                }
                className="w-full rounded-lg border border-[#dfe3e8] p-3 text-[13.5px] text-[#212b36]"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
              <label className="block text-[12px] font-semibold text-[#637381]">
                Slogan Heading
              </label>
              <input
                type="text"
                value={draft.sloganTitle}
                onChange={(e) => onChange({ sloganTitle: e.target.value })}
                className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] font-semibold text-[#212b36]"
              />
              <label className="block text-[13px] font-semibold text-[#212b36]">
                Slogan Text
              </label>
              <input
                type="text"
                value={draft.slogan}
                onChange={(e) => onChange({ slogan: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13.5px] text-[#212b36]"
              />
            </div>
          </div>
        </>
      )}

      {/* ডেলিভারি & রিটার্ন Tab Fields (Always editable regardless of বিস্তারিত mode) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
          <h4 className="text-[14px] font-bold text-[#212b36]">
            ডেলিভারি Tab Content
          </h4>
          <label className="block text-[12px] font-semibold text-[#637381]">
            Delivery Tab Section Heading
          </label>
          <input
            type="text"
            value={draft.shippingTabTitle}
            onChange={(e) => onChange({ shippingTabTitle: e.target.value })}
            placeholder="ডেলিভারি সময়সূচি (বাংলাদেশ)"
            className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] font-semibold text-[#212b36]"
          />
          <label className="block text-[12px] font-semibold text-[#637381]">
            Payment Options (One per line)
          </label>
          <textarea
            rows={3}
            value={draft.shippingPaymentText}
            onChange={(e) => onChange({ shippingPaymentText: e.target.value })}
            className="w-full rounded-lg border border-[#dfe3e8] p-2.5 text-[13px] text-[#212b36]"
          />
          <label className="block text-[12px] font-semibold text-[#637381]">
            Delivery Tab Note
          </label>
          <input
            type="text"
            value={draft.shippingTabNote}
            onChange={(e) => onChange({ shippingTabNote: e.target.value })}
            className="h-9.5 w-full rounded-lg border border-[#dfe3e8] px-3 text-[13px] text-[#212b36]"
          />
        </div>

        <div className="space-y-2 rounded-xl border border-[#dfe3e8] bg-white p-4">
          <h4 className="text-[14px] font-bold text-[#212b36]">
            রিটার্ন Tab Content
          </h4>
          <label className="block text-[12px] font-semibold text-[#637381]">
            Return Policy (One per line)
          </label>
          <textarea
            rows={3}
            value={draft.returnPolicyText}
            onChange={(e) => onChange({ returnPolicyText: e.target.value })}
            className="w-full rounded-lg border border-[#dfe3e8] p-2.5 text-[13px] text-[#212b36]"
          />
          <label className="block text-[12px] font-semibold text-[#637381]">
            Return Excluded Cases (One per line)
          </label>
          <textarea
            rows={3}
            value={draft.returnExcludedText}
            onChange={(e) => onChange({ returnExcludedText: e.target.value })}
            className="w-full rounded-lg border border-[#dfe3e8] p-2.5 text-[13px] text-[#212b36]"
          />
          <label className="block text-[12px] font-semibold text-[#637381]">
            How to Return Steps (One per line)
          </label>
          <textarea
            rows={3}
            value={draft.returnStepsText}
            onChange={(e) => onChange({ returnStepsText: e.target.value })}
            className="w-full rounded-lg border border-[#dfe3e8] p-2.5 text-[13px] text-[#212b36]"
          />
        </div>
      </div>
    </div>
  );
}
