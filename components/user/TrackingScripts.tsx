"use client";

import React from "react";
import Script from "next/script";
import type { PublicTrackingConfig } from "@/db/store";

type TrackEventName = "ViewContent" | "InitiateCheckout" | "Purchase";

interface TrackPayload {
  eventId?: string;
  contentName: string;
  variant?: string;
  value: number;
  quantity?: number;
}

interface PendingMetaEvent {
  eventName: TrackEventName;
  payload: TrackPayload;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    dataLayer?: Array<Record<string, unknown>>;
    __nurshifaPendingMeta?: PendingMetaEvent[];
  }
}

function dispatchMetaEventNow(
  eventName: TrackEventName,
  payload: TrackPayload
) {
  if (typeof window.fbq !== "function") return false;
  const fbPayload = {
    content_name: payload.contentName,
    content_type: "product",
    currency: "BDT",
    value: payload.value,
    num_items: payload.quantity ?? 1,
  };
  if (payload.eventId) {
    window.fbq("track", eventName, fbPayload, { eventID: payload.eventId });
  } else {
    window.fbq("track", eventName, fbPayload);
  }
  return true;
}

export function trackStorefrontEvent(
  eventName: TrackEventName,
  payload: TrackPayload
) {
  if (typeof window === "undefined") return;

  try {
    // Meta Pixel: fire immediately if ready, otherwise queue until fbq initializes
    if (!dispatchMetaEventNow(eventName, payload)) {
      window.__nurshifaPendingMeta = window.__nurshifaPendingMeta || [];
      window.__nurshifaPendingMeta.push({ eventName, payload });
    }

    // Google Tag Manager: always initialize dataLayer first so early events never drop
    window.dataLayer = window.dataLayer || [];
    const gtmEvent =
      eventName === "ViewContent"
        ? "view_item"
        : eventName === "InitiateCheckout"
          ? "begin_checkout"
          : "purchase";

    window.dataLayer.push({
      event: gtmEvent,
      ecommerce: {
        transaction_id: payload.eventId,
        currency: "BDT",
        value: payload.value,
        items: [
          {
            item_name: payload.contentName,
            item_variant: payload.variant,
            quantity: payload.quantity ?? 1,
            price: payload.value,
          },
        ],
      },
    });
  } catch {
    // Ignore client tracking blocker errors
  }
}

export function TrackingScripts({ config }: { config: PublicTrackingConfig }) {
  const validMetaId =
    config.metaPixelEnabled && /^\d{10,22}$/.test(config.metaPixelId)
      ? config.metaPixelId
      : null;

  const validGtmId =
    config.gtmEnabled && /^GTM-[A-Z0-9_-]{4,16}$/i.test(config.gtmId)
      ? config.gtmId
      : null;

  const flushPendingMetaEvents = () => {
    if (typeof window === "undefined") return;
    const pending = window.__nurshifaPendingMeta;
    if (!pending || pending.length === 0) return;
    if (typeof window.fbq !== "function") return;
    while (pending.length > 0) {
      const next = pending.shift();
      if (next) {
        dispatchMetaEventNow(next.eventName, next.payload);
      }
    }
  };

  return (
    <>
      {/* Google Tag Manager */}
      {validGtmId && (
        <>
          <Script id="nurshifa-gtm" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${validGtmId}');`}
          </Script>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${validGtmId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="gtm"
            />
          </noscript>
        </>
      )}

      {/* Meta (Facebook) Pixel */}
      {validMetaId && (
        <>
          <Script
            id="nurshifa-meta-pixel"
            strategy="afterInteractive"
            onReady={flushPendingMetaEvents}
          >
            {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${validMetaId}');
fbq('track', 'PageView');`}
          </Script>
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${validMetaId}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        </>
      )}
    </>
  );
}
