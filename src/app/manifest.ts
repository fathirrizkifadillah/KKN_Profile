import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KKN 111 Desa Muncang — Universitas Siliwangi",
    short_name: "KKN 111 Muncang",
    description:
      "Portal resmi agenda harian, program kerja, dokumentasi, peta digital, dan Profil Desa Muncang 2026 oleh KKN Kelompok 111 Universitas Siliwangi.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#FDFBF7",
    theme_color: "#4A141C",
    lang: "id",
    categories: ["education", "lifestyle", "utilities"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Agenda & Program Kerja",
        short_name: "Proker",
        url: "/proker",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Cerita Harian & Galeri",
        short_name: "Dokumentasi",
        url: "/dokumentasi",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Profil Desa Muncang",
        short_name: "Desa Muncang",
        url: "/desa",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Portal Admin Pengurus",
        short_name: "Admin",
        url: "/admin",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}
