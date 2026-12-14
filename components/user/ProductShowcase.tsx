"use client";

import React, { memo, useState } from "react";
import Image from "next/image";
import {
  buildProductImageAlt,
  DEFAULT_IMAGE_BLUR_DATA_URL,
  shouldSkipNextImageOptimization,
} from "@/lib/image-seo";

interface ProductShowcaseProps {
  image: string;
  images?: string[];
  name: string;
}

export const ProductShowcase = memo(function ProductShowcase({
  image,
  images,
  name,
}: ProductShowcaseProps) {
  const gallery = images && images.length > 0 ? images : [image];
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < gallery.length ? activeIndex : 0;
  const activeSrc = gallery[safeIndex] ?? image;
  const isHeroPrimary = safeIndex === 0;
  const mainAlt = buildProductImageAlt(name, safeIndex, gallery.length);

  return (
    <figure className="order-1 mx-auto w-full max-w-[390px] px-4 pt-3 sm:max-w-[460px] sm:px-0 md:max-w-[500px] lg:col-start-1 lg:row-start-1 lg:mx-0 lg:flex lg:h-full lg:max-w-none lg:flex-col lg:p-0">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#dfe3e8] bg-white shadow-sm lg:aspect-auto lg:min-h-[540px] lg:flex-1 lg:shadow-lp-card">
        <Image
          src={activeSrc}
          alt={mainAlt}
          title={mainAlt}
          fill
          preload={isHeroPrimary}
          loading={isHeroPrimary ? undefined : "eager"}
          fetchPriority={isHeroPrimary ? "high" : "auto"}
          decoding={isHeroPrimary ? "sync" : "async"}
          quality={85}
          placeholder="blur"
          blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
          unoptimized={shouldSkipNextImageOptimization(activeSrc)}
          sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 500px, 720px"
          className="object-contain transition-opacity duration-200 lg:object-cover lg:object-center"
        />

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous product image"
              onClick={() =>
                setActiveIndex(
                  (safeIndex - 1 + gallery.length) % gallery.length
                )
              }
              className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#dfe3e8] bg-white/95 text-[18px] font-bold text-[#212b36] shadow-md transition-transform hover:scale-105 hover:bg-white"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next product image"
              onClick={() => setActiveIndex((safeIndex + 1) % gallery.length)}
              className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#dfe3e8] bg-white/95 text-[18px] font-bold text-[#212b36] shadow-md transition-transform hover:scale-105 hover:bg-white"
            >
              ›
            </button>
            <span className="absolute right-3 bottom-3 rounded-full bg-[#212b36]/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {safeIndex + 1} / {gallery.length}
            </span>
          </>
        )}
      </div>

      {/* Thumbnail strip (only rendered when multiple images exist) */}
      {gallery.length > 1 && (
        <div className="mt-3 flex shrink-0 gap-2.5 overflow-x-auto pb-1">
          {gallery.map((src, idx) => {
            const isActive = idx === safeIndex;
            const thumbAlt = buildProductImageAlt(name, idx, gallery.length);
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View image ${idx + 1}: ${thumbAlt}`}
                aria-current={isActive ? "true" : undefined}
                className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 bg-white transition-all ${
                  isActive
                    ? "border-[#159758] ring-2 ring-[#159758]/20"
                    : "border-[#dfe3e8] opacity-80 hover:opacity-100"
                }`}
              >
                <Image
                  src={src}
                  alt={thumbAlt}
                  fill
                  loading="lazy"
                  decoding="async"
                  quality={70}
                  placeholder="blur"
                  blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
                  unoptimized={shouldSkipNextImageOptimization(src)}
                  sizes="64px"
                  className="object-contain p-0.5"
                />
              </button>
            );
          })}
        </div>
      )}

      <figcaption className="sr-only">{mainAlt}</figcaption>
    </figure>
  );
});
