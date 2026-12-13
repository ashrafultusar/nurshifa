import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DELIVERY_AREAS, SINGLE_PRODUCT } from "@/data/product";
import {
  getCachedSeoStorefront,
  getLiveStorefrontData,
} from "@/lib/queries";
import { LandingFooter } from "@/components/user/LandingFooter";
import { LandingHeader } from "@/components/user/LandingHeader";
import { SingleProductCheckout } from "@/components/user/SingleProductCheckout";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { product, siteConfig } = await getCachedSeoStorefront();
    const title = product.seoTitle || product.name;
    const description = product.seoDescription || product.subtitle;

    return {
      title: { absolute: title },
      description,
      keywords: product.seoKeywords,
      alternates: {
        canonical: "/",
      },
      openGraph: {
        type: "website",
        locale: "bn_BD",
        url: siteUrl,
        siteName: siteConfig.brandName,
        title,
        description,
        images: (product.images?.length ? product.images : [product.image]).map(
          (img) => ({
            url: img,
            width: 1024,
            height: 1024,
            alt: product.name,
          })
        ),
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [product.image],
      },
    };
  } catch {
    return {
      title: {
        absolute: SINGLE_PRODUCT.seoTitle ?? SINGLE_PRODUCT.name,
      },
      description: SINGLE_PRODUCT.seoDescription ?? SINGLE_PRODUCT.subtitle,
      alternates: { canonical: "/" },
    };
  }
}

async function DynamicStorefrontContent() {
  const { product, deliveryAreas, trackingConfig, siteConfig } =
    await getLiveStorefrontData();

  const productImages = (
    product.images?.length ? product.images : [product.image]
  ).map((img) => (img.startsWith("http") ? img : `${siteUrl}${img}`));

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.subtitle,
    image: productImages,
    brand: {
      "@type": "Brand",
      name: siteConfig.brandName,
    },
    offers: product.variants.map((variant) => ({
      "@type": "Offer",
      name: `${product.name} - ${variant.label}`,
      priceCurrency: "BDT",
      price: variant.price,
      availability: variant.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: siteUrl,
    })),
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.brandName,
    url: siteUrl,
    email: siteConfig.email,
    telephone: siteConfig.hotlineDisplay,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address,
      addressLocality: "Dhaka",
      addressCountry: "BD",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([productSchema, organizationSchema]),
        }}
      />
      <LandingHeader siteConfig={siteConfig} />
      <SingleProductCheckout
        product={product}
        deliveryAreas={deliveryAreas}
        trackingConfig={trackingConfig}
        siteConfig={siteConfig}
      />
      <LandingFooter siteConfig={siteConfig} />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <>
          <LandingHeader />
          <SingleProductCheckout
            product={SINGLE_PRODUCT}
            deliveryAreas={DELIVERY_AREAS}
          />
          <LandingFooter />
        </>
      }
    >
      <DynamicStorefrontContent />
    </Suspense>
  );
}
