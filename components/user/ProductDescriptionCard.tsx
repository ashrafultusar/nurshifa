import React from "react";
import Image from "next/image";
import {
  DELIVERY_AREAS,
  DeliveryArea,
  ProductRichDescription,
  SINGLE_PRODUCT,
  SITE_CONFIG,
} from "@/data/product";
import type { SiteProfileConfig } from "@/db/store";
import {
  buildDescriptionImageAlt,
  DEFAULT_IMAGE_BLUR_DATA_URL,
  shouldSkipNextImageOptimization,
} from "@/lib/image-seo";
import { sanitizeRichHtml } from "@/lib/sanitize-html";
import { TruckIcon } from "./Icons";
import { ProductDescriptionTabs } from "./ProductDescriptionTabs";

interface ProductDescriptionCardProps {
  productName?: string;
  description: string;
  highlights: string[];
  howToUse: string;
  richDescription?: ProductRichDescription;
  deliveryAreas?: DeliveryArea[];
  siteConfig?: SiteProfileConfig;
  className?: string;
}

function startsWithEmojiOrSymbol(text: string): boolean {
  return /^[\u{1F300}-\u{1FAFF}\u2600-\u27BF✅❌🔹📦⏱️📞📧🌿⚖️🧾👩‍⚕️🤝🚚🟢❗⚠️]/u.test(
    text.trim()
  );
}

function extractHtmlAttr(attrs: string, name: string): string {
  const regex = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` +
      "`]+))",
    "i"
  );
  const match = attrs.match(regex);
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

type HtmlSegment =
  | { type: "html"; content: string }
  | {
      type: "image";
      src: string;
      alt: string;
      title?: string;
      width?: number;
      height?: number;
      className?: string;
    };

function splitRichHtmlWithNextImages(
  safeHtml: string,
  shortProductTitle: string
): HtmlSegment[] {
  const segments: HtmlSegment[] = [];
  const imgTagRegex = /<img\b([^>]*?)\s*\/?>/gi;
  let lastIndex = 0;
  let imgCounter = 0;

  for (const match of safeHtml.matchAll(imgTagRegex)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      const htmlChunk = safeHtml.slice(lastIndex, matchIndex);
      if (htmlChunk.trim()) {
        segments.push({ type: "html", content: htmlChunk });
      }
    }

    const rawAttrs = match[1] ?? "";
    const src = decodeBasicHtmlEntities(extractHtmlAttr(rawAttrs, "src"));
    if (src) {
      imgCounter += 1;
      const rawAlt = decodeBasicHtmlEntities(extractHtmlAttr(rawAttrs, "alt"));
      const rawTitle = decodeBasicHtmlEntities(
        extractHtmlAttr(rawAttrs, "title")
      );
      const rawClass = extractHtmlAttr(rawAttrs, "class");
      const rawWidth = Number(extractHtmlAttr(rawAttrs, "width"));
      const rawHeight = Number(extractHtmlAttr(rawAttrs, "height"));

      segments.push({
        type: "image",
        src,
        alt:
          rawAlt && rawAlt !== "Product description image"
            ? rawAlt
            : `${shortProductTitle} — বিবরণী ছবি ${imgCounter}`,
        title: rawTitle || undefined,
        width:
          Number.isFinite(rawWidth) && rawWidth > 0 ? rawWidth : undefined,
        height:
          Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : undefined,
        className: rawClass || undefined,
      });
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < safeHtml.length) {
    const tail = safeHtml.slice(lastIndex);
    if (tail.trim()) {
      segments.push({ type: "html", content: tail });
    }
  }

  return segments;
}

export function ProductDescriptionCard({
  productName,
  description,
  highlights,
  howToUse,
  richDescription,
  deliveryAreas,
  siteConfig,
  className,
}: ProductDescriptionCardProps) {
  const shortProductTitle = productName
    ? productName.split("-")[0]?.split("(")[0]?.trim() || productName
    : "Primal Gold";

  const defaults = SINGLE_PRODUCT.richDescription ?? {};
  const rich = richDescription ?? defaults;

  const descriptionImageTitle =
    rich.descriptionImageTitle ?? defaults.descriptionImageTitle ?? "";

  const descriptionImages = Array.from(
    new Set(
      [
        ...(Array.isArray(rich.descriptionImages) ? rich.descriptionImages : []),
        rich.descriptionImage ?? "",
      ]
        .map((u) => u.trim())
        .filter(Boolean)
    )
  );

  const useCustomHtml = Boolean(rich.useCustomHtml && rich.customHtml?.trim());
  const safeCustomHtml =
    useCustomHtml && rich.customHtml ? sanitizeRichHtml(rich.customHtml) : "";
  const customHtmlSegments = safeCustomHtml
    ? splitRichHtmlWithNextImages(safeCustomHtml, shortProductTitle)
    : [];

  const ingredientsTitle =
    rich.ingredientsTitle ??
    defaults.ingredientsTitle ??
    "🌿 মূল উপাদানসমূহ ও তাদের গুণাগুণ:";
  const ingredients = rich.ingredients ?? defaults.ingredients ?? [];

  const highlightsTitle =
    rich.highlightsTitle ?? `✅ কেন ${shortProductTitle} আলাদা?`;

  const comparisonTitle =
    rich.comparisonTitle ?? `⚖️ সাধারণ পণ্য বনাম ${shortProductTitle}:`;
  const comparisonLeftHeader =
    rich.comparisonLeftHeader ?? defaults.comparisonLeftHeader ?? "⚠️ সাধারণ মিক্স";
  const comparisonRightHeader =
    rich.comparisonRightHeader ?? `🌿 ${shortProductTitle}`;
  const comparisonRows = rich.comparisonRows ?? defaults.comparisonRows ?? [];

  const howToUseTitle =
    rich.howToUseTitle ?? defaults.howToUseTitle ?? "🧾 সেবন পদ্ধতি:";
  const cautionNote = rich.cautionNote ?? defaults.cautionNote ?? "";

  const benefitsTitle =
    rich.benefitsTitle ?? defaults.benefitsTitle ?? "👩‍⚕️ যেসব ক্ষেত্রে কার্যকর:";
  const benefits = rich.benefits ?? defaults.benefits ?? [];

  const trustTitle =
    rich.trustTitle ??
    defaults.trustTitle ??
    "🤝 বিশ্বাসযোগ্যতা ও গ্রাহক প্রতিক্রিয়া:";
  const trustPoints = rich.trustPoints ?? defaults.trustPoints ?? [];

  const deliverySupportTitle =
    rich.deliverySupportTitle ??
    defaults.deliverySupportTitle ??
    "🚚 Delivery & Support:";
  const deliverySupportPoints =
    rich.deliverySupportPoints ?? defaults.deliverySupportPoints ?? [];

  const sloganTitle = rich.sloganTitle ?? defaults.sloganTitle ?? "🟢 স্লোগান:";
  const slogan = rich.slogan ?? defaults.slogan ?? "";

  const shippingTabTitle =
    rich.shippingTabTitle ??
    defaults.shippingTabTitle ??
    "ডেলিভারি সময়সূচি (বাংলাদেশ)";
  const shippingPaymentOptions =
    rich.shippingPaymentOptions ?? defaults.shippingPaymentOptions ?? [];
  const shippingTabNote = rich.shippingTabNote ?? defaults.shippingTabNote ?? "";

  const returnPolicyPoints =
    rich.returnPolicyPoints ?? defaults.returnPolicyPoints ?? [];
  const returnExcludedPoints =
    rich.returnExcludedPoints ?? defaults.returnExcludedPoints ?? [];
  const returnSteps = rich.returnSteps ?? defaults.returnSteps ?? [];

  const hotlineDisplay =
    siteConfig?.hotlineDisplay ?? SITE_CONFIG.hotlineDisplay;
  const hotlineHref = siteConfig?.hotlineHref ?? SITE_CONFIG.hotlineHref;
  const supportEmail = siteConfig?.email ?? SITE_CONFIG.email;
  const activeAreas =
    deliveryAreas && deliveryAreas.length > 0 ? deliveryAreas : DELIVERY_AREAS;

  const howToUseSteps = howToUse
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const trimmedDescription = description.trim();
  const descStartsWithTitle = trimmedDescription
    .toLowerCase()
    .startsWith(shortProductTitle.toLowerCase());

  const descriptionPanel =
    useCustomHtml && customHtmlSegments.length > 0 ? (
      <div className="rich-description-prose space-y-3">
        {customHtmlSegments.map((seg, idx) =>
          seg.type === "html" ? (
            <div
              key={`html-${idx}`}
              dangerouslySetInnerHTML={{ __html: seg.content }}
            />
          ) : (
            <figure key={`img-${seg.src}-${idx}`} className="my-2">
              <Image
                src={seg.src}
                alt={seg.alt}
                title={seg.title || seg.alt}
                width={seg.width ?? 1200}
                height={seg.height ?? 900}
                sizes="(max-width: 639px) calc(100vw - 64px), (max-width: 1023px) calc(100vw - 96px), 1160px"
                quality={85}
                loading="lazy"
                decoding="async"
                placeholder="blur"
                blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
                unoptimized={shouldSkipNextImageOptimization(seg.src)}
                style={{ width: "auto", height: "auto", maxWidth: "100%" }}
                className={
                  seg.className ||
                  "my-2 h-auto max-w-full rounded-md border border-[#dfe3e8]"
                }
              />
              <figcaption className="sr-only">{seg.alt}</figcaption>
            </figure>
          )
        )}
      </div>
    ) : (
      <div className="space-y-4 text-[14px] leading-[23px] text-[#212b36] lg:text-[15px] lg:leading-[25px]">
        {/* Uploaded Lab Test / Certificate / Description Images */}
        {descriptionImages.length > 0 && (
          <div className="space-y-2">
            {descriptionImageTitle && (
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{descriptionImageTitle}</strong>
              </h3>
            )}
            <div className="space-y-3">
              {descriptionImages.map((imgUrl, idx) => {
                const imgAlt = buildDescriptionImageAlt(
                  descriptionImageTitle,
                  shortProductTitle,
                  idx
                );
                return (
                  <figure key={`${imgUrl}-${idx}`}>
                    <Image
                      src={imgUrl}
                      alt={imgAlt}
                      title={imgAlt}
                      width={1200}
                      height={900}
                      sizes="(max-width: 639px) calc(100vw - 64px), (max-width: 1023px) calc(100vw - 96px), 1160px"
                      quality={85}
                      loading="lazy"
                      decoding="async"
                      placeholder="blur"
                      blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
                      unoptimized={shouldSkipNextImageOptimization(imgUrl)}
                      style={{ width: "auto", height: "auto", maxWidth: "100%" }}
                      className="my-2 rounded-md border border-[#dfe3e8]"
                    />
                    <figcaption className="sr-only">{imgAlt}</figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        )}

        {/* Intro Description Paragraph */}
        {trimmedDescription && (
          <p className="text-[#212b36]">
            {descStartsWithTitle ? (
              <>
                <strong>{shortProductTitle}</strong>
                {trimmedDescription.slice(shortProductTitle.length)}
              </>
            ) : (
              <>
                <strong>{shortProductTitle}</strong> — {trimmedDescription}
              </>
            )}
          </p>
        )}

        {/* Ingredients Table */}
        {ingredients.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
              <strong>{ingredientsTitle}</strong>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-[#dfe3e8]">
                <thead>
                  <tr>
                    <th className="border border-[#dfe3e8] bg-[#f4f6f8] px-2.5 py-1.5 text-center text-[13.5px] font-semibold text-[#212b36]">
                      উপাদান
                    </th>
                    <th className="border border-[#dfe3e8] bg-[#f4f6f8] px-2.5 py-1.5 text-center text-[13.5px] font-semibold text-[#212b36]">
                      উপকারিতা
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ingredients.map((row, idx) => (
                    <tr key={`${row.name}-${idx}`}>
                      <td className="border border-[#dfe3e8] px-2.5 py-1.5 text-[13.5px] text-[#212b36]">
                        <strong>{row.name}</strong>
                      </td>
                      <td className="border border-[#dfe3e8] px-2.5 py-1.5 text-[13.5px] text-[#212b36]">
                        {row.benefit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Why Separate / Highlights */}
        {highlights.length > 0 && (
          <>
            <hr className="border-[#dfe3e8]" />
            <div className="space-y-2">
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{highlightsTitle}</strong>
              </h3>
              <ul className="ml-5 list-disc space-y-1 text-[14px] text-[#212b36]">
                {highlights.map((item, idx) => (
                  <li key={`${item}-${idx}`}>
                    <p>
                      {startsWithEmojiOrSymbol(item) ? item : `✅ ${item}`}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Comparison Table */}
        {comparisonRows.length > 0 && (
          <>
            <hr className="border-[#dfe3e8]" />
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{comparisonTitle}</strong>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full table-auto border-collapse border border-[#dfe3e8]">
                  <thead>
                    <tr>
                      <th className="border border-[#dfe3e8] bg-[#f4f6f8] px-2.5 py-1.5 text-center text-[13.5px] font-semibold text-[#212b36]">
                        {comparisonLeftHeader}
                      </th>
                      <th className="border border-[#dfe3e8] bg-[#f4f6f8] px-2.5 py-1.5 text-center text-[13.5px] font-semibold text-[#212b36]">
                        {comparisonRightHeader}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row, idx) => (
                      <tr key={`${row.left}-${idx}`}>
                        <td className="border border-[#dfe3e8] px-2.5 py-1.5 text-[13.5px] text-[#212b36]">
                          {row.left}
                        </td>
                        <td className="border border-[#dfe3e8] px-2.5 py-1.5 text-[13.5px] text-[#212b36]">
                          {row.right}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* How To Use + Highlighted Caution */}
        {(howToUseSteps.length > 0 || cautionNote) && (
          <>
            <hr className="border-[#dfe3e8]" />
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{howToUseTitle}</strong>
              </h3>
              {howToUseSteps.length > 0 && (
                <ol className="ml-5 list-decimal space-y-1 text-[14px] text-[#212b36]">
                  {howToUseSteps.map((step, idx) => (
                    <li key={`${step}-${idx}`}>
                      <p>{step}</p>
                    </li>
                  ))}
                </ol>
              )}
              {cautionNote && (
                <p className="text-[14px] text-[#212b36]">
                  <strong>❗ সতর্কতা:</strong>{" "}
                  <mark className="bg-[#fef08a] px-1 py-0.5 text-[#212b36]">
                    {cautionNote}
                  </mark>
                </p>
              )}
            </div>
          </>
        )}

        {/* Effective Benefits */}
        {benefits.length > 0 && (
          <>
            <hr className="border-[#dfe3e8]" />
            <div className="space-y-2">
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{benefitsTitle}</strong>
              </h3>
              <ul className="ml-5 list-disc space-y-1 text-[14px] text-[#212b36]">
                {benefits.map((item, idx) => (
                  <li key={`${item}-${idx}`}>
                    <p>
                      {startsWithEmojiOrSymbol(item) ? item : `✅ ${item}`}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Trust & Social Proof */}
        {trustPoints.length > 0 && (
          <>
            <hr className="border-[#dfe3e8]" />
            <div className="space-y-2">
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{trustTitle}</strong>
              </h3>
              <ul className="ml-5 list-disc space-y-1 text-[14px] text-[#212b36]">
                {trustPoints.map((item, idx) => (
                  <li key={`${item}-${idx}`}>
                    <p>
                      {startsWithEmojiOrSymbol(item) ? item : `🔹 ${item}`}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Delivery & Support (Dynamic Helpline & Email) */}
        <hr className="border-[#dfe3e8]" />
        <div className="space-y-2">
          <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
            <strong>{deliverySupportTitle}</strong>
          </h3>
          <ul className="ml-5 list-disc space-y-1 text-[14px] text-[#212b36]">
            {deliverySupportPoints.map((item, idx) => (
              <li key={`${item}-${idx}`}>
                <p>{item}</p>
              </li>
            ))}
            <li>
              <p>
                📞 হেল্পলাইন:{" "}
                <a
                  href={hotlineHref}
                  className="text-blue-600 underline hover:text-blue-700"
                >
                  {hotlineDisplay}
                </a>
              </p>
            </li>
            <li>
              <p>
                📧 Email:{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-blue-600 underline hover:text-blue-700"
                >
                  {supportEmail}
                </a>
              </p>
            </li>
          </ul>
        </div>

        {/* Slogan */}
        {slogan && (
          <>
            <hr className="border-[#dfe3e8]" />
            <div className="space-y-1.5">
              <h3 className="text-[15px] font-bold text-[#212b36] sm:text-[16px]">
                <strong>{sloganTitle}</strong>
              </h3>
              <p className="text-[14.5px] font-bold text-[#212b36]">
                <strong>&ldquo;{slogan}&rdquo;</strong>
              </p>
            </div>
          </>
        )}
      </div>
    );

  const shippingPanel = (
    <>
      <div className="flex items-center gap-2 font-medium text-[#212b36]">
        <TruckIcon className="h-4 w-4 text-[#212b36]" />
        <span>{shippingTabTitle}</span>
      </div>
      <ul className="list-inside list-disc space-y-1 text-[#212b36]">
        {activeAreas.map((area) => (
          <li key={area.id}>
            {area.label}: ৳{area.charge}
            {area.estimatedDays ? ` (${area.estimatedDays})` : ""}
          </li>
        ))}
      </ul>

      {shippingPaymentOptions.length > 0 && (
        <>
          <div className="font-medium text-[#212b36]">পেমেন্ট অপশন</div>
          <ul className="list-inside list-disc space-y-1 text-[#212b36]">
            {shippingPaymentOptions.map((opt, idx) => (
              <li key={`${opt}-${idx}`}>{opt}</li>
            ))}
          </ul>
        </>
      )}

      {shippingTabNote && (
        <p className="text-[13.5px] text-[#637381]">{shippingTabNote}</p>
      )}
    </>
  );

  const returnsPanel = (
    <>
      {returnPolicyPoints.length > 0 && (
        <>
          <div className="font-medium text-[#212b36]">রিটার্ন নীতি</div>
          <ul className="list-inside list-disc space-y-1 text-[#212b36]">
            {returnPolicyPoints.map((item, idx) => (
              <li key={`${item}-${idx}`}>{item}</li>
            ))}
          </ul>
        </>
      )}

      {returnExcludedPoints.length > 0 && (
        <>
          <div className="font-medium text-[#212b36]">রিটার্ন প্রযোজ্য নয়</div>
          <ul className="list-inside list-disc space-y-1 text-[#212b36]">
            {returnExcludedPoints.map((item, idx) => (
              <li key={`${item}-${idx}`}>{item}</li>
            ))}
          </ul>
        </>
      )}

      {returnSteps.length > 0 && (
        <>
          <div className="font-medium text-[#212b36]">
            কিভাবে রিটার্ন করবেন
          </div>
          <ol className="list-inside list-decimal space-y-1 text-[#212b36]">
            {returnSteps.map((step, idx) => (
              <li key={`${step}-${idx}`}>
                {idx === 0 && !/\d{5,}/.test(step) ? (
                  <>
                    {step}{" "}
                    <a
                      href={hotlineHref}
                      className="font-semibold text-[#159758] underline"
                    >
                      ({hotlineDisplay})
                    </a>
                  </>
                ) : (
                  step
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );

  return (
    <ProductDescriptionTabs
      className={className}
      descriptionPanel={descriptionPanel}
      shippingPanel={shippingPanel}
      returnsPanel={returnsPanel}
    />
  );
}
