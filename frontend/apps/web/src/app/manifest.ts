import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gelavu — Tournament Management & City Circuit",
    short_name: "Gelavu",
    description:
      "Discover local tournaments, lock your doubles partner with 50/50 UPI split-pay, and track live QR court scores.",
    start_url: "/",
    display: "standalone",
    background_color: "#06070a",
    theme_color: "#06070a",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/Logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
