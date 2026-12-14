import React from "react";
import type { Metadata } from "next";
import { SINGLE_PRODUCT } from "@/data/product";
import {
  buildProductImageAlt,
  extractAllProductSeoImages,
  toAbsoluteImageUrl,
} from "@/lib/image-seo";
import {
  getCachedSeoStorefront,
  getCachedStorefrontData,
} from "@/lib/queries";
import { LandingFooter } from "@/components/user/LandingFooter";
import { LandingHeader } from "@/components/user/LandingHeader";
import { ProductDescriptionCard } from "@/components/user/ProductDescriptionCard";
import { SingleProductCheckout } from "@/components/user/SingleProductCheckout";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { product, siteConfig } = await getCachedSeoStorefront();
    const title = product.seoTitle || product.name;
    const description =
      product.seoDescription || product.description || product.subtitle;
    const gallery = product.images?.length ? product.images : [product.image];
    const absoluteImages = gallery.map((img) =>
      toAbsoluteImageUrl(img, siteUrl)
    );

    return {
      title: { absolute: title },
      description,
      keywords: product.seoKeywords,
      authors: [{ name: siteConfig.brandName, url: siteUrl }],
      creator: siteConfig.brandName,
      publisher: siteConfig.brandName,
      alternates: {
        canonical: siteUrl,
      },
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
      openGraph: {
        type: "website",
        locale: "bn_BD",
        url: siteUrl,
        siteName: siteConfig.brandName,
        title,
        description,
        images: absoluteImages.map((imgUrl, idx) => ({
          url: imgUrl,
          width: 1024,
          height: 1024,
          alt: buildProductImageAlt(product.name, idx, absoluteImages.length),
        })),
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: absoluteImages,
      },
    };
  } catch {
    return {
      title: {
        absolute: SINGLE_PRODUCT.seoTitle ?? SINGLE_PRODUCT.name,
      },
      description: SINGLE_PRODUCT.seoDescription ?? SINGLE_PRODUCT.subtitle,
      alternates: { canonical: siteUrl },
    };
  }
}

export default async function HomePage() {
  const { product, deliveryAreas, trackingConfig, siteConfig } =
    await getCachedStorefrontData();

  const productImages = (
    product.images?.length ? product.images : [product.image]
  ).map((img) => toAbsoluteImageUrl(img, siteUrl));

  const allSeoImageObjects = extractAllProductSeoImages(product).map(
    (img, idx, list) => ({
      "@type": "ImageObject",
      url: toAbsoluteImageUrl(img, siteUrl),
      contentUrl: toAbsoluteImageUrl(img, siteUrl),
      caption: buildProductImageAlt(product.name, idx, list.length),
      representativeOfPage: idx === 0,
    })
  );

  const sameAsUrls = (siteConfig.socials ?? [])
    .map((s) => s.href?.trim())
    .filter((href): href is string => Boolean(href && href.startsWith("http")));

  const contactPoints = [
    {
      "@type": "ContactPoint",
      telephone: siteConfig.hotlineDisplay,
      contactType: "customer service",
      areaServed: "BD",
      availableLanguage: ["bn", "en"],
    },
    ...(siteConfig.whatsappNumber?.trim()
      ? [
          {
            "@type": "ContactPoint",
            telephone: siteConfig.whatsappNumber.trim(),
            contactType: "customer support",
            areaServed: "BD",
            availableLanguage: ["bn", "en"],
          },
        ]
      : []),
    ...(siteConfig.telesalesNumbers ?? []).map((num) => ({
      "@type": "ContactPoint",
      telephone: num.display,
      contactType: "sales",
      areaServed: "BD",
      availableLanguage: ["bn", "en"],
    })),
  ];

  const absoluteLogoUrl = siteConfig.logoUrl
    ? toAbsoluteImageUrl(siteConfig.logoUrl, siteUrl)
    : "";

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: siteConfig.brandName,
    description: siteConfig.tagline,
    url: siteUrl,
    ...(absoluteLogoUrl
      ? {
          logo: {
            "@type": "ImageObject",
            url: absoluteLogoUrl,
            caption: `${siteConfig.brandName} Logo`,
          },
        }
      : {}),
    email: siteConfig.email,
    telephone: siteConfig.hotlineDisplay,
    contactPoint: contactPoints,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address,
      addressLocality: "Dhaka",
      addressCountry: "BD",
    },
    ...(sameAsUrls.length > 0 ? { sameAs: sameAsUrls } : {}),
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: siteConfig.brandName,
    url: siteUrl,
    inLanguage: "bn-BD",
    publisher: { "@id": `${siteUrl}/#organization` },
  };

  const webpageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${siteUrl}/#webpage`,
    url: siteUrl,
    name: product.seoTitle || product.name,
    description:
      product.seoDescription || product.description || product.subtitle,
    inLanguage: "bn-BD",
    isPartOf: { "@id": `${siteUrl}/#website` },
    primaryImageOfPage: allSeoImageObjects[0],
    associatedMedia: allSeoImageObjects,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: siteConfig.brandName,
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: product.name,
        item: siteUrl,
      },
    ],
  };

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${siteUrl}/#product`,
    sku: product.id,
    name: product.name,
    description: product.description || product.subtitle,
    image: productImages,
    category: "Health & Organic Superfood",
    brand: {
      "@type": "Brand",
      name: siteConfig.brandName,
    },
    offers: product.variants.map((variant) => ({
      "@type": "Offer",
      sku: `${product.id}-${variant.id}`,
      name: `${product.name} - ${variant.label}`,
      priceCurrency: "BDT",
      price: variant.price,
      itemCondition: "https://schema.org/NewCondition",
      availability: variant.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: siteUrl,
      seller: {
        "@type": "Organization",
        name: siteConfig.brandName,
      },
    })),
  };

  const deliveryFaqAnswer = deliveryAreas
    .map(
      (a) =>
        `${a.label}: ৳${a.charge}${a.estimatedDays ? ` (${a.estimatedDays})` : ""}`
    )
    .join(", ");

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      ...(product.howToUse
        ? [
            {
              "@type": "Question",
              name: `${product.name} কীভাবে সেবন করবেন?`,
              acceptedAnswer: {
                "@type": "Answer",
                text: product.howToUse,
              },
            },
          ]
        : []),
      ...(deliveryFaqAnswer
        ? [
            {
              "@type": "Question",
              name: "সারা বাংলাদেশে ডেলিভারি চার্জ ও সময় কত?",
              acceptedAnswer: {
                "@type": "Answer",
                text: `ক্যাশ অন ডেলিভারি সুবিধা রয়েছে — ${deliveryFaqAnswer}।`,
              },
            },
          ]
        : []),
    ],
  };

  const structuredData = [
    organizationSchema,
    websiteSchema,
    webpageSchema,
    breadcrumbSchema,
    productSchema,
    ...(faqSchema.mainEntity.length > 0 ? [faqSchema] : []),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />
      <LandingHeader siteConfig={siteConfig} />
      <SingleProductCheckout
        product={product}
        deliveryAreas={deliveryAreas}
        trackingConfig={trackingConfig}
        siteConfig={siteConfig}
        descriptionSlot={
          <ProductDescriptionCard
            productName={product.name}
            description={product.description}
            highlights={product.highlights}
            howToUse={product.howToUse}
            richDescription={product.richDescription}
            deliveryAreas={deliveryAreas}
            siteConfig={siteConfig}
          />
        }
      />
      <LandingFooter siteConfig={siteConfig} />
    </>
  );
}
