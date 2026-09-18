import type { MetadataRoute } from "next";

// Hiermee kun je de app als snelkoppeling op je beginscherm zetten.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sportschema",
    short_name: "Sportschema",
    description: "Trainingslogboek voor Push, Pull en Legs.",
    start_url: "/",
    display: "standalone",
    background_color: "#FBF7F0",
    theme_color: "#FBF7F0",
    orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
