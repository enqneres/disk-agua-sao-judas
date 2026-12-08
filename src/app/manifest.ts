import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Disk Água",
    short_name: "Disk Água",
    description: "Peça seu galão de água mineral com entrega rápida.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F2F8FC",
    theme_color: "#06266F",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.jpg", sizes: "192x192", type: "image/jpeg", purpose: "any" },
      { src: "/icons/icon-512.jpg", sizes: "512x512", type: "image/jpeg", purpose: "any" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
