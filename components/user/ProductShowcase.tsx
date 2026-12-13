"use client";

import React, { useState } from "react";
import Image from "next/image";

interface ProductShowcaseProps {
  image: string;
  images?: string[];
  name: string;
}

export function ProductShowcase({
  image,
  images,
  name,
}: ProductShowcaseProps) {
  const gallery = images && images.length > 0 ? images : [image];
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < gallery.length ? activeIndex : 0;
  const activeSrc = gallery[safeIndex] ?? image;

  return (
    <div className="order-1 w-full lg:col-start-1 lg:row-start-1 lg:max-w-[536px]">
      <div className="relative aspect-square w-full overflow-hidden bg-[#f7f8e8] lg:rounded-2xl">
        <Image
          src={activeSrc}
          alt={name}
          fill
          preload
          sizes="(max-width: 991px) 100vw, 536px"
          className="object-cover transition-opacity duration-200"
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
              className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[18px] font-bold text-[#212b36] shadow-md transition-transform hover:scale-105 hover:bg-white"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next product image"
              onClick={() => setActiveIndex((safeIndex + 1) % gallery.length)}
              className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[18px] font-bold text-[#212b36] shadow-md transition-transform hover:scale-105 hover:bg-white"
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
        <div className="mt-3 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-0">
          {gallery.map((src, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View image ${idx + 1}`}
                className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 bg-[#f7f8e8] transition-all ${
                  isActive
                    ? "border-[#159758] ring-2 ring-[#159758]/20"
                    : "border-[#dfe3e8] opacity-75 hover:opacity-100"
                }`}
              >
                <Image
                  src={src}
                  alt={`${name} thumbnail ${idx + 1}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
