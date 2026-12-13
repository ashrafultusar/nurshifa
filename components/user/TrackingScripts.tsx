"use client";

import React from "react";
import Script from "next/script";
import type { PublicTrackingConfig } from "@/db/store";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    ttq?: {
      track?: (event: string, data?: Record<string, unknown>) => void;
    };
  }
}

export function trackStorefrontEvent(
  eventName: "ViewContent" | "InitiateCheckout" | "Purchase",
  payload: {
    eventId?: string;
    contentName: string;
    variant?: string;
    value: number;
    quantity?: number;
  }
) {
  if (typeof window === "undefined") return;

  try {
    if (typeof window.fbq === "function") {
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
    }

    if (Array.isArray(window.dataLayer)) {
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
    }

    if (typeof window.gtag === "function") {
      const gaEvent =
        eventName === "ViewContent"
          ? "view_item"
          : eventName === "InitiateCheckout"
            ? "begin_checkout"
            : "purchase";

      window.gtag("event", gaEvent, {
        transaction_id: payload.eventId,
        currency: "BDT",
        value: payload.value,
      });
    }

    if (window.ttq && typeof window.ttq.track === "function") {
      const ttEvent =
        eventName === "Purchase" ? "CompletePayment" : eventName;
      window.ttq.track(ttEvent, {
        content_name: payload.contentName,
        currency: "BDT",
        value: payload.value,
        quantity: payload.quantity ?? 1,
      });
    }
  } catch {
    // Ignore client tracking blocker errors
  }
}

export function TrackingScripts({ config }: { config: PublicTrackingConfig }) {
  const validMetaId =
    config.metaPixelEnabled && /^\d{10,20}$/.test(config.metaPixelId)
      ? config.metaPixelId
      : null;

  const validGtmId =
    config.gtmEnabled && /^GTM-[A-Z0-9]{4,14}$/i.test(config.gtmId)
      ? config.gtmId
      : null;

  const validGa4Id =
    config.ga4Enabled && /^G-[A-Z0-9]{6,16}$/i.test(config.ga4MeasurementId)
      ? config.ga4MeasurementId
      : null;

  const validTiktokId =
    config.tiktokPixelEnabled && /^[A-Z0-9]{10,32}$/i.test(config.tiktokPixelId)
      ? config.tiktokPixelId
      : null;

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
          <Script id="nurshifa-meta-pixel" strategy="afterInteractive">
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

      {/* Google Analytics 4 */}
      {validGa4Id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${validGa4Id}`}
            strategy="afterInteractive"
          />
          <Script id="nurshifa-ga4" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${validGa4Id}');`}
          </Script>
        </>
      )}

      {/* TikTok Pixel */}
      {validTiktokId && (
        <Script id="nurshifa-tiktok-pixel" strategy="afterInteractive">
          {`!function (w, d, t) {
w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
ttq.load('${validTiktokId}');
ttq.page();
}(window, document, 'ttq');`}
        </Script>
      )}
    </>
  );
}
