import type { MetadataRoute } from "next";
import { STORE_NAME } from "@/lib/shared";

// Lets phones install the shop as an app. The icons are the mark from public/logo/full.webp.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", start_url: "/", scope: "/", display: "standalone", lang: "en",
    name: STORE_NAME, short_name: "Azvora",
    description: "Watches delivered across Pakistan. Pay by cash on delivery.",
    background_color: "#0c0c0d", theme_color: "#0c0c0d", categories: ["shopping"],
    icons: [
      { src: "/app/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "My orders", url: "/track" }, { name: "All watches", url: "/products" }],
  };
}
