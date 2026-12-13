import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nurshifa — Primal Gold Organic Superfood",
    short_name: "Nurshifa",
    description:
      "Pure organic honey, nuts & herbal superfood blend — Cash on Delivery across Bangladesh.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f9f3",
    theme_color: "#159758",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
