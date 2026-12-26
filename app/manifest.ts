
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Topázio | Gestão empresarial",
    short_name: "Topázio",
    description:
      "Sistema de gestão empresarial desenvolvido pela RumoFalcão.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#101C36",
    theme_color: "#101C36",
    orientation: "any",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}