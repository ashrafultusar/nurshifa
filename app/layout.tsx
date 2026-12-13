import type { Metadata, Viewport } from "next";
import { Baloo_Da_2 } from "next/font/google";
import { SINGLE_PRODUCT, SITE_CONFIG } from "@/data/product";
import "./globals.css";

const balooDa2 = Baloo_Da_2({
  variable: "--font-baloo-da-2",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  preload: true,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#159758",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: SITE_CONFIG.brandName,
  title: {
    default: SINGLE_PRODUCT.seoTitle ?? SINGLE_PRODUCT.name,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description: SINGLE_PRODUCT.seoDescription ?? SINGLE_PRODUCT.subtitle,
  keywords: SINGLE_PRODUCT.seoKeywords,
  authors: [{ name: SITE_CONFIG.brandName, url: siteUrl }],
  creator: SITE_CONFIG.brandName,
  publisher: SITE_CONFIG.brandName,
  category: "Health & Organic Food",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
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
    siteName: SITE_CONFIG.brandName,
    title: SINGLE_PRODUCT.seoTitle ?? SINGLE_PRODUCT.name,
    description: SINGLE_PRODUCT.seoDescription ?? SINGLE_PRODUCT.subtitle,
    images: [
      {
        url: SINGLE_PRODUCT.image,
        width: 1024,
        height: 1024,
        alt: SINGLE_PRODUCT.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SINGLE_PRODUCT.seoTitle ?? SINGLE_PRODUCT.name,
    description: SINGLE_PRODUCT.seoDescription ?? SINGLE_PRODUCT.subtitle,
    images: [SINGLE_PRODUCT.image],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="bn"
      className={`${balooDa2.variable} ${balooDa2.className} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className="min-h-full flex flex-col bg-[#f1f9f3] text-[#212b36]">
        {children}
      </body>
    </html>
  );
}
