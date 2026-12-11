import type { Metadata } from "next";

export const SITE_URL = "https://kkn111muncang.vedora.my.id";
export const SITE_NAME = "KKN 111 Desa Muncang — Universitas Siliwangi";
export const SITE_SHORT_NAME = "KKN 111 Desa Muncang";
export const DEFAULT_OG_IMAGE = "/images/muncang/pemandangan-2.jpg";

export function buildAbsoluteUrl(path: string = "/"): string {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function createPageMetadata({
  title,
  description,
  path,
  keywords = [],
  image = DEFAULT_OG_IMAGE,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
}): Metadata {
  const canonical = buildAbsoluteUrl(path);
  const fullTitle = `${title} | ${SITE_SHORT_NAME}`;

  return {
    title,
    description,
    keywords: [
      "KKN 111 Desa Muncang",
      "KKN Universitas Siliwangi",
      "Desa Muncang Sodonghilir",
      "Tasikmalaya",
      ...keywords,
    ],
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: canonical,
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}
